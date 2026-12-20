import mongoose from 'mongoose';
import { env } from './env.js';

export const connectDB = async () => {
  try {
    await mongoose.connect(env.MONGO_URI);
    console.info(`MongoDB connected: ${mongoose.connection.host}`);
    return mongoose.connection;
  } catch (error) {
    throw new Error(
      'MongoDB connection failed. Check MONGO_URI and database availability.',
      { cause: error },
    );
  }
};

mongoose.connection.on('error', () => {
  console.error('MongoDB connection error.');
});

mongoose.connection.on('disconnected', () => {
  console.warn('MongoDB disconnected.');
});

export const disconnectDB = async () => {
  await mongoose.disconnect();
};

export default { connectDB, disconnectDB };