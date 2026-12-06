const {
  RETURN_STATUSES,
  ITEM_CONDITIONS,
  ValidationError,
  NotFoundError,
  ConflictError,
  roundCurrency,
  canTransition,
  createReturnRecord,
} = require('../models/return.model');

const RETURN_EVENTS_TOPIC = 'return-events';

class ReturnService {
  constructor({ returnRepository, eventBus, metrics = null }) {
    this.returnRepository = returnRepository;
    this.eventBus = eventBus;
    this.metrics = metrics;
  }

  async requestReturn(payload) {
    const record = createReturnRecord(payload);
    const created = await this.returnRepository.create(record);
    if (this.metrics) {
      this.metrics.returnsRequestedTotal += 1;
    }
    return created;
  }

  async listReturns(filters = {}) {
    return this.returnRepository.findAll(filters);
  }

  async getReturnById(id) {
    if (!id) {
      throw new ValidationError('Return id is required');
    }
    const record = await this.returnRepository.findById(id);
    if (!record) {
      throw new NotFoundError(`Return ${id} not found`);
    }
    return record;
  }

  async inspectReturn(id, { inspectorId, condition, notes = '', passed = true } = {}) {
    const existing = await this.getReturnById(id);
    if (!canTransition(existing.status, RETURN_STATUSES.INSPECTED)) {
      throw new ConflictError(`Cannot inspect return in status ${existing.status}`);
    }

    const normalizedCondition = String(condition || 'OPENED').toUpperCase();
    if (!ITEM_CONDITIONS.includes(normalizedCondition)) {
      throw new ValidationError(`Invalid item condition: ${normalizedCondition}`);
    }
    if (!inspectorId || typeof inspectorId !== 'string' || !inspectorId.trim()) {
      throw new ValidationError('inspectorId is required');
    }

    return this.returnRepository.update(id, {
      status: RETURN_STATUSES.INSPECTED,
      inspection: {
        inspectorId: inspectorId.trim(),
        condition: normalizedCondition,
        notes: String(notes),
        passed: Boolean(passed),
        inspectedAt: new Date().toISOString(),
      },
    });
  }

  async approveReturn(id, { approvedAmount } = {}) {
    const existing = await this.getReturnById(id);
    if (!canTransition(existing.status, RETURN_STATUSES.APPROVED)) {
      throw new ConflictError(`Cannot approve return in status ${existing.status}`);
    }

    const amount =
      approvedAmount !== undefined && approvedAmount !== null
        ? roundCurrency(Number(approvedAmount))
        : existing.refundAmount;

    if (!Number.isFinite(amount) || amount <= 0 || amount > existing.refundAmount) {
      throw new ValidationError(
        `approvedAmount must be between 0 and ${existing.refundAmount}`
      );
    }

    return this.returnRepository.update(id, {
      status: RETURN_STATUSES.APPROVED,
      approvedAmount: amount,
    });
  }

  async rejectReturn(id, { reason } = {}) {
    const existing = await this.getReturnById(id);
    if (!canTransition(existing.status, RETURN_STATUSES.REJECTED)) {
      throw new ConflictError(`Cannot reject return in status ${existing.status}`);
    }
    if (!reason || typeof reason !== 'string' || !reason.trim()) {
      throw new ValidationError('Rejection reason is required');
    }

    return this.returnRepository.update(id, {
      status: RETURN_STATUSES.REJECTED,
      rejectionReason: reason.trim(),
    });
  }

  async initiateRefund(id, { paymentId } = {}) {
    const existing = await this.getReturnById(id);
    if (!canTransition(existing.status, RETURN_STATUSES.REFUND_INITIATED)) {
      throw new ConflictError(
        `Cannot initiate refund for return in status ${existing.status}`
      );
    }

    const amount = existing.approvedAmount ?? existing.refundAmount;
    const resolvedPaymentId = paymentId || existing.paymentId;

    const updated = await this.returnRepository.update(id, {
      status: RETURN_STATUSES.REFUND_INITIATED,
      paymentId: resolvedPaymentId,
    });

    await this.eventBus.publish(RETURN_EVENTS_TOPIC, {
      eventType: 'RefundInitiated',
      data: {
        returnId: updated.id,
        orderId: updated.orderId,
        paymentId: resolvedPaymentId,
        userId: updated.userId,
        amount,
        currency: updated.currency,
        reason: updated.reason,
      },
    });

    if (this.metrics) {
      this.metrics.refundsInitiatedTotal += 1;
    }

    return updated;
  }

  async handleExternalEvent(event) {
    if (!event || !event.eventType || !event.data) return null;
    if (event.eventType === 'RefundCompleted' && event.data.orderId) {
      const candidates = await this.returnRepository.findAll({
        orderId: event.data.orderId,
        status: RETURN_STATUSES.REFUND_INITIATED,
      });
      if (candidates.length > 0) {
        return this.returnRepository.update(candidates[0].id, {
          status: RETURN_STATUSES.REFUNDED,
          refundTransactionId: event.data.refundId || null,
        });
      }
    }
    return null;
  }
}

module.exports = {
  ReturnService,
  RETURN_EVENTS_TOPIC,
};
