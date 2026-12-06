const crypto = require('crypto');
const {
  PAYMENT_STATUSES,
  ValidationError,
  NotFoundError,
  ConflictError,
  roundCurrency,
  canTransition,
  createPaymentRecord,
} = require('../models/payment.model');

const PAYMENT_EVENTS_TOPIC = 'payment-events';

class PaymentService {
  constructor({ paymentRepository, eventBus, metrics = null }) {
    this.paymentRepository = paymentRepository;
    this.eventBus = eventBus;
    this.metrics = metrics;
  }

  async processPayment(payload, headerIdempotencyKey = null) {
    const idempotencyKey = headerIdempotencyKey || payload?.idempotencyKey || null;

    if (idempotencyKey) {
      const existing = await this.paymentRepository.findByIdempotencyKey(
        String(idempotencyKey).trim()
      );
      if (existing) {
        if (
          payload?.orderId &&
          (existing.orderId !== String(payload.orderId).trim() ||
            existing.amount !== roundCurrency(Number(payload.amount)))
        ) {
          throw new ConflictError(
            'Idempotency key already used with different payment parameters'
          );
        }
        return { payment: existing, idempotentReplay: true };
      }
    }

    const record = createPaymentRecord({ ...payload, idempotencyKey });
    const created = await this.paymentRepository.create(record);

    await this.eventBus.publish(PAYMENT_EVENTS_TOPIC, {
      eventType: 'PaymentInitiated',
      data: {
        paymentId: created.id,
        orderId: created.orderId,
        userId: created.userId,
        amount: created.amount,
        currency: created.currency,
        paymentMethod: created.paymentMethod,
        status: created.status,
      },
    });

    // Move to PROCESSING
    if (!canTransition(created.status, PAYMENT_STATUSES.PROCESSING)) {
      throw new ConflictError('Cannot transition payment to PROCESSING');
    }
    await this.paymentRepository.update(created.id, {
      status: PAYMENT_STATUSES.PROCESSING,
    });

    const shouldFail =
      Boolean(payload.simulateFailure) ||
      payload.cardLast4 === '0000' ||
      payload.forceStatus === 'FAILED';

    if (shouldFail) {
      const failureReason = payload.failureReason || 'Payment declined by gateway';
      const failed = await this.paymentRepository.update(created.id, {
        status: PAYMENT_STATUSES.FAILED,
        failureReason,
      });

      await this.eventBus.publish(PAYMENT_EVENTS_TOPIC, {
        eventType: 'PaymentFailed',
        data: {
          paymentId: failed.id,
          orderId: failed.orderId,
          userId: failed.userId,
          amount: failed.amount,
          currency: failed.currency,
          reason: failureReason,
          status: failed.status,
        },
      });

      if (this.metrics) {
        this.metrics.paymentsFailedTotal += 1;
      }

      return { payment: failed, idempotentReplay: false };
    }

    const transactionRef = `TXN-${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
    const completed = await this.paymentRepository.update(created.id, {
      status: PAYMENT_STATUSES.COMPLETED,
      transactionRef,
    });

    await this.eventBus.publish(PAYMENT_EVENTS_TOPIC, {
      eventType: 'PaymentCompleted',
      data: {
        paymentId: completed.id,
        orderId: completed.orderId,
        userId: completed.userId,
        amount: completed.amount,
        currency: completed.currency,
        transactionRef: completed.transactionRef,
        status: completed.status,
      },
    });

    if (this.metrics) {
      this.metrics.paymentsCompletedTotal += 1;
    }

    return { payment: completed, idempotentReplay: false };
  }

  async getPaymentById(id) {
    if (!id) {
      throw new ValidationError('Payment id is required');
    }
    const payment = await this.paymentRepository.findById(id);
    if (!payment) {
      throw new NotFoundError(`Payment ${id} not found`);
    }
    return payment;
  }

  async listPayments(filters = {}) {
    return this.paymentRepository.findAll(filters);
  }

  async refundPayment(id, { amount, reason = 'Customer refund' } = {}) {
    const payment = await this.getPaymentById(id);

    const remaining = roundCurrency(payment.amount - payment.refundedAmount);
    if (remaining <= 0) {
      throw new ConflictError('Payment has already been fully refunded');
    }

    const refundAmount =
      amount !== undefined && amount !== null ? roundCurrency(Number(amount)) : remaining;

    if (!Number.isFinite(refundAmount) || refundAmount <= 0) {
      throw new ValidationError('Refund amount must be a positive number');
    }
    if (refundAmount > remaining) {
      throw new ValidationError(
        `Refund amount ${refundAmount} exceeds remaining refundable balance ${remaining}`
      );
    }

    const newRefundedTotal = roundCurrency(payment.refundedAmount + refundAmount);
    const nextStatus =
      newRefundedTotal >= payment.amount
        ? PAYMENT_STATUSES.REFUNDED
        : PAYMENT_STATUSES.PARTIALLY_REFUNDED;

    if (!canTransition(payment.status, nextStatus)) {
      throw new ConflictError(
        `Cannot refund payment in status ${payment.status}`
      );
    }

    const refundEntry = {
      refundId: crypto.randomUUID(),
      amount: refundAmount,
      reason,
      createdAt: new Date().toISOString(),
    };

    const updated = await this.paymentRepository.update(id, {
      refundedAmount: newRefundedTotal,
      status: nextStatus,
      refunds: [...(payment.refunds || []), refundEntry],
    });

    await this.eventBus.publish(PAYMENT_EVENTS_TOPIC, {
      eventType: 'RefundCompleted',
      data: {
        paymentId: updated.id,
        orderId: updated.orderId,
        userId: updated.userId,
        refundId: refundEntry.refundId,
        refundAmount,
        totalRefunded: updated.refundedAmount,
        currency: updated.currency,
        status: updated.status,
      },
    });

    if (this.metrics) {
      this.metrics.refundsCompletedTotal += 1;
    }

    return updated;
  }

  async handleExternalEvent(event) {
    if (!event || !event.eventType || !event.data) return null;
    if (event.eventType === 'RefundInitiated' && event.data.paymentId) {
      return this.refundPayment(event.data.paymentId, {
        amount: event.data.amount,
        reason: event.data.reason || 'Return refund initiated',
      });
    }
    return null;
  }
}

module.exports = {
  PaymentService,
  PAYMENT_EVENTS_TOPIC,
};
