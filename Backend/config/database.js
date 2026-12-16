const mongoose = require('mongoose');
const { env } = require('./env');

const connectDatabase = async (uri = env.mongodbUri) => {
  if (!uri) {
    throw new Error('MONGODB_URI is not configured');
  }

  mongoose.set('strictQuery', true);

  const connection = await mongoose.connect(uri, {
    autoIndex: env.nodeEnv !== 'production',
  });

  return connection;
};

const disconnectDatabase = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
};

module.exports = {
  connectDatabase,
  disconnectDatabase,
};
