import mongoose from 'mongoose';
import { env } from './env';

let isConnected = false;

export async function connectDB(): Promise<typeof mongoose> {
  if (isConnected && mongoose.connection.readyState === 1) {
    return mongoose;
  }

  if (!env.MONGODB_URI) {
    throw new Error(
      'MONGODB_URI is not defined. Please configure your MongoDB Atlas connection string in backend/.env.'
    );
  }

  mongoose.set('strictQuery', true);

  const conn = await mongoose.connect(env.MONGODB_URI, {
    maxPoolSize: 15,
    serverSelectionTimeoutMS: 10000,
    socketTimeoutMS: 45000,
  });

  isConnected = true;
  console.log(`✅ MongoDB Atlas connected: ${conn.connection.host}`);
  return conn;
}

export async function disconnectDB(): Promise<void> {
  if (!isConnected) return;
  await mongoose.disconnect();
  isConnected = false;
}
