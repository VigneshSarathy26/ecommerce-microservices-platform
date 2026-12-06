const crypto = require('crypto');

class InMemoryEventBus {
  constructor() {
    this.publishedEvents = [];
    this.subscribers = new Map();
    this.connected = true;
  }

  async connect() {
    this.connected = true;
  }

  async isReady() {
    return this.connected;
  }

  async publish(topic, event) {
    const envelope = {
      topic,
      eventId: event.eventId || crypto.randomUUID(),
      eventType: event.eventType,
      occurredAt: event.occurredAt || new Date().toISOString(),
      data: event.data,
    };
    this.publishedEvents.push(envelope);
    const handlers = this.subscribers.get(topic) || [];
    for (const handler of handlers) {
      await handler(envelope);
    }
    return envelope;
  }

  async subscribe(topics, handler) {
    const list = Array.isArray(topics) ? topics : [topics];
    for (const topic of list) {
      if (!this.subscribers.has(topic)) {
        this.subscribers.set(topic, []);
      }
      this.subscribers.get(topic).push(handler);
    }
  }

  getEvents(eventType) {
    if (!eventType) return [...this.publishedEvents];
    return this.publishedEvents.filter((e) => e.eventType === eventType);
  }

  clear() {
    this.publishedEvents = [];
  }

  async disconnect() {
    this.connected = false;
  }
}

class KafkaEventBus {
  constructor({
    brokers,
    clientId = 'return-refund-service',
    groupId = 'return-refund-service-group',
  }) {
    const { Kafka } = require('kafkajs');
    this.kafka = new Kafka({ clientId, brokers });
    this.producer = this.kafka.producer();
    this.consumer = this.kafka.consumer({ groupId });
    this.connected = false;
    this.consumerRunning = false;
  }

  async connect() {
    if (!this.connected) {
      await this.producer.connect();
      this.connected = true;
    }
  }

  async isReady() {
    return this.connected;
  }

  async publish(topic, event) {
    await this.connect();
    const envelope = {
      eventId: event.eventId || crypto.randomUUID(),
      eventType: event.eventType,
      occurredAt: event.occurredAt || new Date().toISOString(),
      data: event.data,
    };
    await this.producer.send({
      topic,
      messages: [
        {
          key: String(event.data?.returnId || event.data?.orderId || envelope.eventId),
          value: JSON.stringify(envelope),
        },
      ],
    });
    return { topic, ...envelope };
  }

  async subscribe(topics, handler) {
    const list = Array.isArray(topics) ? topics : [topics];
    await this.consumer.connect();
    for (const topic of list) {
      await this.consumer.subscribe({ topic, fromBeginning: false });
    }
    if (!this.consumerRunning) {
      this.consumerRunning = true;
      await this.consumer.run({
        eachMessage: async ({ topic, message }) => {
          if (!message.value) return;
          const parsed = JSON.parse(message.value.toString());
          await handler({ topic, ...parsed });
        },
      });
    }
  }

  async disconnect() {
    if (this.connected) {
      await this.producer.disconnect();
      this.connected = false;
    }
    if (this.consumerRunning) {
      await this.consumer.disconnect();
      this.consumerRunning = false;
    }
  }
}

function createEventBus({ kafkaBrokers, clientId = 'return-refund-service', groupId } = {}) {
  if (kafkaBrokers && process.env.NODE_ENV !== 'test' && process.env.USE_IN_MEMORY !== 'true') {
    const brokers = Array.isArray(kafkaBrokers)
      ? kafkaBrokers
      : String(kafkaBrokers)
          .split(',')
          .map((b) => b.trim())
          .filter(Boolean);
    if (brokers.length > 0) {
      return new KafkaEventBus({ brokers, clientId, groupId: groupId || `${clientId}-group` });
    }
  }
  return new InMemoryEventBus();
}

module.exports = {
  InMemoryEventBus,
  KafkaEventBus,
  createEventBus,
};
