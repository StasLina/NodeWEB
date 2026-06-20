const { Kafka } = require('kafkajs');
const { processImage } = require('../processor/image-processor');
const { sendMessage } = require('./producer');
const { connectProducer } = require('./producer');

const kafka = new Kafka({
  clientId: 'image-worker',
  brokers: [(process.env.KAFKA_BROKER || 'localhost:9092')],
});

const consumer = kafka.consumer({ groupId: 'image-worker-group' });

async function startConsumer() {
  await connectProducer();
  await consumer.connect();
  await consumer.subscribe({ topic: 'image.uploaded', fromBeginning: true });

  await consumer.run({
    eachMessage: async ({ topic, partition, message }) => {
      try {
        const data = JSON.parse(message.value.toString());
        console.log('Received image processing task:', data.filename);

        const result = await processImage(data);

        await sendMessage('image.processed', {
          filename: result.filename,
          status: 'ready',
          processedPath: result.processedPath,
          type: data.type,
        });

        console.log('Image processed successfully:', result.filename);
      } catch (err) {
        console.error('Error processing image message:', err);
      }
    },
  });
}

module.exports = { startConsumer };
