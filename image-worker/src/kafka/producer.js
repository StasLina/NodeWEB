const { Kafka } = require('kafkajs');

const kafka = new Kafka({
  clientId: 'image-worker',
  brokers: [(process.env.KAFKA_BROKER || 'localhost:9092')],
});

const producer = kafka.producer();

async function connectProducer() {
  await producer.connect();
  console.log('Kafka producer connected');
}

async function sendMessage(topic, message) {
  try {
    await producer.send({
      topic,
      messages: [{ key: message.filename, value: JSON.stringify(message) }],
    });
    console.log(`Message sent to topic ${topic}:`, message.filename);
  } catch (err) {
    console.error('Failed to send Kafka message:', err);
  }
}

module.exports = { connectProducer, sendMessage };
