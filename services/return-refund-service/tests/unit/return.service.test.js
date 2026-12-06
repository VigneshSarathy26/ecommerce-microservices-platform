const { ReturnService } = require('../../src/services/return.service');
const { InMemoryReturnRepository } = require('../../src/repositories/return.repository');
const { InMemoryEventBus } = require('../../src/repositories/eventBus');
const {
  RETURN_STATUSES,
  ConflictError,
  ValidationError,
} = require('../../src/models/return.model');

describe('Return & Refund Service', () => {
  let returnRepository;
  let eventBus;
  let returnService;

  beforeEach(() => {
    returnRepository = new InMemoryReturnRepository();
    eventBus = new InMemoryEventBus();
    returnService = new ReturnService({ returnRepository, eventBus });
  });

  test('should complete return lifecycle and emit RefundInitiated', async () => {
    const requested = await returnService.requestReturn({
      orderId: 'ord-1',
      userId: 'usr-1',
      paymentId: 'pay-1',
      reason: 'Defective item',
      orderStatus: 'DELIVERED',
      deliveredAt: new Date().toISOString(),
      items: [{ productId: 'sku-1', quantity: 1, unitPrice: 120 }],
    });
    expect(requested.status).toBe(RETURN_STATUSES.REQUESTED);
    expect(requested.refundAmount).toBe(120);

    const inspected = await returnService.inspectReturn(requested.id, {
      inspectorId: 'insp-1',
      condition: 'DEFECTIVE',
      passed: true,
    });
    expect(inspected.status).toBe(RETURN_STATUSES.INSPECTED);

    const approved = await returnService.approveReturn(requested.id);
    expect(approved.status).toBe(RETURN_STATUSES.APPROVED);

    const refunded = await returnService.initiateRefund(requested.id);
    expect(refunded.status).toBe(RETURN_STATUSES.REFUND_INITIATED);

    const events = eventBus.getEvents('RefundInitiated');
    expect(events).toHaveLength(1);
    expect(events[0].data.amount).toBe(120);
  });

  test('should enforce return eligibility for non-delivered or expired orders', async () => {
    await expect(
      returnService.requestReturn({
        orderId: 'ord-2',
        userId: 'usr-1',
        reason: 'Changed mind',
        orderStatus: 'PENDING',
        items: [{ productId: 'sku-1', quantity: 1, unitPrice: 50 }],
      })
    ).rejects.toThrow(ConflictError);

    const oldDelivery = new Date(Date.now() - 45 * 24 * 60 * 60 * 1000).toISOString();
    await expect(
      returnService.requestReturn({
        orderId: 'ord-3',
        userId: 'usr-1',
        reason: 'Too late',
        orderStatus: 'DELIVERED',
        deliveredAt: oldDelivery,
        items: [{ productId: 'sku-1', quantity: 1, unitPrice: 50 }],
      })
    ).rejects.toThrow(ConflictError);
  });

  test('should reject invalid state transitions and support rejection flow', async () => {
    const reqRecord = await returnService.requestReturn({
      orderId: 'ord-4',
      userId: 'usr-1',
      reason: 'Wrong size',
      items: [{ productId: 'sku-2', quantity: 1, unitPrice: 40 }],
    });

    await expect(returnService.initiateRefund(reqRecord.id)).rejects.toThrow(ConflictError);

    const rejected = await returnService.rejectReturn(reqRecord.id, {
      reason: 'Item shows heavy wear',
    });
    expect(rejected.status).toBe(RETURN_STATUSES.REJECTED);

    await expect(
      returnService.requestReturn({
        orderId: 'ord-5',
        userId: 'usr-1',
        reason: 'Empty items',
        items: [],
      })
    ).rejects.toThrow(ValidationError);
  });
});
