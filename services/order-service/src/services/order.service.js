const {
  ORDER_STATUSES,
  ValidationError,
  NotFoundError,
  ConflictError,
  canTransition,
  createOrderRecord,
} = require('../models/order.model');

const ORDER_EVENTS_TOPIC = 'order-events';

class OrderService {
  constructor({ orderRepository, eventBus, metrics = null }) {
    this.orderRepository = orderRepository;
    this.eventBus = eventBus;
    this.metrics = metrics;
  }

  async createOrder(payload) {
    const order = createOrderRecord(payload);
    const saved = await this.orderRepository.create(order);

    await this.eventBus.publish(ORDER_EVENTS_TOPIC, {
      eventType: 'OrderCreated',
      data: {
        orderId: saved.id,
        userId: saved.userId,
        items: saved.items,
        subtotal: saved.subtotal,
        discountAmount: saved.discountAmount,
        taxAmount: saved.taxAmount,
        shippingFee: saved.shippingFee,
        totalAmount: saved.totalAmount,
        currency: saved.currency,
        status: saved.status,
      },
    });

    if (this.metrics) {
      this.metrics.ordersCreatedTotal += 1;
    }

    return saved;
  }

  async listOrders(filters = {}) {
    if (filters.status && !Object.values(ORDER_STATUSES).includes(filters.status)) {
      throw new ValidationError(`Invalid order status filter: ${filters.status}`);
    }
    return this.orderRepository.findAll(filters);
  }

  async getOrderById(id) {
    if (!id) {
      throw new ValidationError('Order id is required');
    }
    const order = await this.orderRepository.findById(id);
    if (!order) {
      throw new NotFoundError(`Order ${id} not found`);
    }
    return order;
  }

  async cancelOrder(id, reason = 'Cancelled by customer') {
    const existing = await this.getOrderById(id);
    if (!canTransition(existing.status, ORDER_STATUSES.CANCELLED)) {
      throw new ConflictError(
        `Cannot cancel order in status ${existing.status}`
      );
    }

    const updated = await this.orderRepository.update(id, {
      status: ORDER_STATUSES.CANCELLED,
      cancellationReason: reason || 'Cancelled by customer',
    });

    await this.eventBus.publish(ORDER_EVENTS_TOPIC, {
      eventType: 'OrderCancelled',
      data: {
        orderId: updated.id,
        userId: updated.userId,
        reason: updated.cancellationReason,
        status: updated.status,
      },
    });

    if (this.metrics) {
      this.metrics.ordersCancelledTotal += 1;
    }

    return updated;
  }

  async updateOrderStatus(id, nextStatus) {
    if (!Object.values(ORDER_STATUSES).includes(nextStatus)) {
      throw new ValidationError(`Invalid target order status: ${nextStatus}`);
    }

    const existing = await this.getOrderById(id);
    if (!canTransition(existing.status, nextStatus)) {
      throw new ConflictError(
        `Invalid order status transition from ${existing.status} to ${nextStatus}`
      );
    }

    const updated = await this.orderRepository.update(id, { status: nextStatus });

    if (nextStatus === ORDER_STATUSES.CONFIRMED) {
      await this.eventBus.publish(ORDER_EVENTS_TOPIC, {
        eventType: 'OrderConfirmed',
        data: {
          orderId: updated.id,
          userId: updated.userId,
          status: updated.status,
        },
      });
    }

    return updated;
  }

  async handleExternalEvent(event) {
    if (!event || !event.eventType || !event.data) return null;
    const { orderId } = event.data;
    if (!orderId) return null;

    if (event.eventType === 'PaymentCompleted') {
      const existing = await this.orderRepository.findById(orderId);
      if (existing && canTransition(existing.status, ORDER_STATUSES.CONFIRMED)) {
        return this.updateOrderStatus(orderId, ORDER_STATUSES.CONFIRMED);
      }
    }

    if (event.eventType === 'PaymentFailed') {
      const existing = await this.orderRepository.findById(orderId);
      if (existing && canTransition(existing.status, ORDER_STATUSES.CANCELLED)) {
        return this.cancelOrder(orderId, event.data.reason || 'Payment failed');
      }
    }

    return null;
  }
}

module.exports = {
  OrderService,
  ORDER_EVENTS_TOPIC,
};
