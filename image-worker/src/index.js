require('dotenv').config();
const mongoose = require('mongoose');
const { startConsumer } = require('./kafka/consumer');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/eduplatform';
const PORT = process.env.PORT || 3001;

async function main() {
  await mongoose.connect(MONGODB_URI);
  console.log('Image Worker connected to MongoDB');

  await startConsumer();
  console.log('Image Worker listening for Kafka messages');

  console.log(`Image Worker running on port ${PORT}`);
}

main().catch(console.error);
