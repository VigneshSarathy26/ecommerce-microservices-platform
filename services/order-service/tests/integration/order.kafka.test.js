const { createApp } = require('../../src/app');
const { InMemoryOrderRepository } = require('../../src/repositories/order.repository');
const { InMemoryEventBus } = require('../../src/repositories/eventBus');

describe('Order Service Kafka Integration', () => {
  test('publishes OrderCreated and consumes PaymentCompleted events', async () => {
    const orderRepository = new InMemoryOrderRepository();
    const eventBus = new InMemoryEventBus();
    const app = createApp({ orderRepository, eventBus });
    const { orderService } = app.locals;

    await eventBus.subscribe(['payment-events'], (evt) =>
      orderService.handleExternalEvent(evt)
    );

    const order = await orderService.createOrder({
      userId: 'user-kafka',
      items: [{ productId: 'item-1', price: 75, quantity: 1 }],
    });

    expect(eventBus.getEvents('OrderCreated')).toHaveLength(1);

    await eventBus.publish('payment-events', {
      eventType: 'PaymentCompleted',
      data: { orderId: order.id, paymentId: 'pay-1' },
    });

    const refreshed = await orderService.getOrderById(order.id);
    expect(refreshed.status).toBe('CONFIRMED');
    expect(eventBus.getEvents('OrderConfirmed')).toHaveLength(1);
  });
});
