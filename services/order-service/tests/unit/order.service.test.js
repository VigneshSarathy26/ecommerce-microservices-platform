const { OrderService } = require('../../src/services/order.service');
const { InMemoryOrderRepository } = require('../../src/repositories/order.repository');
const { InMemoryEventBus } = require('../../src/repositories/eventBus');
const {
  ORDER_STATUSES,
  calculateOrderTotals,
  ValidationError,
  ConflictError,
  NotFoundError,
} = require('../../src/models/order.model');

describe('Order Service', () => {
  let orderRepository;
  let eventBus;
  let orderService;

  beforeEach(() => {
    orderRepository = new InMemoryOrderRepository();
    eventBus = new InMemoryEventBus();
    orderService = new OrderService({ orderRepository, eventBus });
  });

  test('should calculate order total', () => {
    const items = [
      { productId: 'prod-1', price: 1000, quantity: 2 },
      { productId: 'prod-2', price: 500, quantity: 1 },
    ];

    const totals = calculateOrderTotals(items);

    expect(totals.subtotal).toBe(2500);
    expect(totals.totalAmount).toBe(2500);
  });

  test('should reject empty orders', async () => {
    await expect(
      orderService.createOrder({
        userId: 'user-1',
        items: [],
      })
    ).rejects.toThrow(ValidationError);
  });

  test('should create an order, persist it, and emit OrderCreated event', async () => {
    const order = await orderService.createOrder({
      userId: 'user-42',
      items: [
        { productId: 'sku-1', price: 25.5, quantity: 2 },
        { productId: 'sku-2', price: 10, quantity: 1 },
      ],
      discount: 5,
      taxRate: 0.1,
      shippingFee: 4.5,
      currency: 'usd',
    });

    expect(order.id).toBeDefined();
    expect(order.status).toBe(ORDER_STATUSES.PENDING);
    expect(order.subtotal).toBe(61);
    expect(order.discountAmount).toBe(5);
    expect(order.taxAmount).toBe(5.6);
    expect(order.shippingFee).toBe(4.5);
    expect(order.totalAmount).toBe(66.1);
    expect(order.currency).toBe('USD');

    const events = eventBus.getEvents('OrderCreated');
    expect(events).toHaveLength(1);
    expect(events[0].data.orderId).toBe(order.id);
    expect(events[0].data.totalAmount).toBe(66.1);
  });

  test('should cancel a pending order and emit OrderCancelled event', async () => {
    const created = await orderService.createOrder({
      userId: 'user-1',
      items: [{ productId: 'sku-1', price: 100, quantity: 1 }],
    });

    const cancelled = await orderService.cancelOrder(created.id, 'Changed mind');
    expect(cancelled.status).toBe(ORDER_STATUSES.CANCELLED);
    expect(cancelled.cancellationReason).toBe('Changed mind');

    const events = eventBus.getEvents('OrderCancelled');
    expect(events).toHaveLength(1);
    expect(events[0].data.orderId).toBe(created.id);
  });

  test('should reject invalid state transitions when cancelling shipped order', async () => {
    const created = await orderService.createOrder({
      userId: 'user-1',
      items: [{ productId: 'sku-1', price: 100, quantity: 1 }],
    });
    await orderService.updateOrderStatus(created.id, ORDER_STATUSES.CONFIRMED);
    await orderService.updateOrderStatus(created.id, ORDER_STATUSES.SHIPPED);

    await expect(orderService.cancelOrder(created.id)).rejects.toThrow(ConflictError);
  });

  test('should throw NotFoundError for unknown order id', async () => {
    await expect(orderService.getOrderById('non-existent')).rejects.toThrow(NotFoundError);
  });

  test('should transition order status on PaymentCompleted and PaymentFailed events', async () => {
    const order1 = await orderService.createOrder({
      userId: 'user-1',
      items: [{ productId: 'sku-1', price: 50, quantity: 1 }],
    });
    const order2 = await orderService.createOrder({
      userId: 'user-2',
      items: [{ productId: 'sku-2', price: 80, quantity: 1 }],
    });

    await orderService.handleExternalEvent({
      eventType: 'PaymentCompleted',
      data: { orderId: order1.id },
    });
    await orderService.handleExternalEvent({
      eventType: 'PaymentFailed',
      data: { orderId: order2.id, reason: 'Insufficient funds' },
    });

    const updated1 = await orderService.getOrderById(order1.id);
    const updated2 = await orderService.getOrderById(order2.id);

    expect(updated1.status).toBe(ORDER_STATUSES.CONFIRMED);
    expect(updated2.status).toBe(ORDER_STATUSES.CANCELLED);
    expect(updated2.cancellationReason).toBe('Insufficient funds');
  });
});
