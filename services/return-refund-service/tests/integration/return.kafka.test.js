const { createApp } = require('../../src/app');
const { InMemoryReturnRepository } = require('../../src/repositories/return.repository');
const { InMemoryEventBus } = require('../../src/repositories/eventBus');

describe('Return & Refund Service Kafka Integration', () => {
  test('emits RefundInitiated and transitions to REFUNDED on RefundCompleted', async () => {
    const returnRepository = new InMemoryReturnRepository();
    const eventBus = new InMemoryEventBus();
    const app = createApp({ returnRepository, eventBus });
    const { returnService } = app.locals;

    await eventBus.subscribe(['payment-events'], (evt) =>
      returnService.handleExternalEvent(evt)
    );

    const reqRecord = await returnService.requestReturn({
      orderId: 'ord-k-1',
      userId: 'usr-k-1',
      paymentId: 'pay-k-1',
      reason: 'Wrong item sent',
      items: [{ productId: 'sku-k', quantity: 1, unitPrice: 80 }],
    });
    await returnService.inspectReturn(reqRecord.id, {
      inspectorId: 'insp-k',
      condition: 'NEW',
    });
    await returnService.approveReturn(reqRecord.id);
    await returnService.initiateRefund(reqRecord.id);

    expect(eventBus.getEvents('RefundInitiated')).toHaveLength(1);

    await eventBus.publish('payment-events', {
      eventType: 'RefundCompleted',
      data: { orderId: 'ord-k-1', refundId: 'ref-tx-99' },
    });

    const completed = await returnService.getReturnById(reqRecord.id);
    expect(completed.status).toBe('REFUNDED');
    expect(completed.refundTransactionId).toBe('ref-tx-99');
  });
});
