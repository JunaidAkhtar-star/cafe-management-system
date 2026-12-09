import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';

const backendEnvPath = path.resolve(__dirname, '../../.env');
const cwdEnvPath = path.resolve(process.cwd(), '.env');
dotenv.config({ path: fs.existsSync(backendEnvPath) ? backendEnvPath : cwdEnvPath });

export const env = {
  PORT: parseInt(process.env.PORT || '5000', 10),
  NODE_ENV: process.env.NODE_ENV || 'development',
  FRONTEND_URL: process.env.FRONTEND_URL || 'http://localhost:3000',
  MONGODB_URI: process.env.MONGODB_URI || '',
  JWT_SECRET: process.env.JWT_SECRET || 'brew-and-bliss-dev-secret-change-in-prod',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME || '',
  CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY || '',
  CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET || '',
  RAZORPAY_KEY_ID: process.env.RAZORPAY_KEY_ID || '',
  RAZORPAY_KEY_SECRET: process.env.RAZORPAY_KEY_SECRET || '',
  SMTP_HOST: process.env.SMTP_HOST || '',
  SMTP_PORT: parseInt(process.env.SMTP_PORT || '587', 10),
  SMTP_USER: process.env.SMTP_USER || '',
  SMTP_PASS: process.env.SMTP_PASS || '',
  EMAIL_FROM: process.env.EMAIL_FROM || 'Mootku Cafe & Resto <mootkucafe@gmail.com>',
  TWILIO_ACCOUNT_SID: process.env.TWILIO_ACCOUNT_SID || '',
  TWILIO_AUTH_TOKEN: process.env.TWILIO_AUTH_TOKEN || '',
  TWILIO_PHONE_NUMBER: process.env.TWILIO_PHONE_NUMBER || '',
  SEED_ROLES: {
    admin: {
      email: process.env.SEED_ADMIN_EMAIL || 'admin@mootkucafe.com',
      password: process.env.SEED_ADMIN_PASSWORD || 'MootkuAdmin@123',
    },
    manager: {
      email: process.env.SEED_MANAGER_EMAIL || 'manager@mootkucafe.com',
      password: process.env.SEED_MANAGER_PASSWORD || 'MootkuStaff@123',
    },
    cashier: {
      email: process.env.SEED_CASHIER_EMAIL || 'cashier@mootkucafe.com',
      password: process.env.SEED_CASHIER_PASSWORD || 'MootkuStaff@123',
    },
    waiter: {
      email: process.env.SEED_WAITER_EMAIL || 'waiter@mootkucafe.com',
      password: process.env.SEED_WAITER_PASSWORD || 'MootkuStaff@123',
    },
    chef: {
      email: process.env.SEED_CHEF_EMAIL || 'chef@mootkucafe.com',
      password: process.env.SEED_CHEF_PASSWORD || 'MootkuStaff@123',
    },
    delivery: {
      email: process.env.SEED_DELIVERY_EMAIL || 'delivery@mootkucafe.com',
      password: process.env.SEED_DELIVERY_PASSWORD || 'MootkuStaff@123',
    },
    customer: {
      email: process.env.SEED_CUSTOMER_EMAIL || 'aarav@example.com',
      password: process.env.SEED_CUSTOMER_PASSWORD || 'Customer@123',
    },
    customer2: {
      email: process.env.SEED_CUSTOMER2_EMAIL || 'meera@example.com',
      password: process.env.SEED_CUSTOMER2_PASSWORD || 'Customer@123',
    },
  },
} as const;
