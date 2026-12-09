import nodemailer from 'nodemailer';
import { env } from '../config/env';

const isSmtpConfigured = Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS);

const transporter = isSmtpConfigured
  ? nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASS,
      },
    })
  : null;

export async function sendEmail(params: {
  to: string;
  subject: string;
  html: string;
}): Promise<{ sent: boolean; mode: 'smtp' | 'simulated' }> {
  if (!transporter) {
    console.log(`[Email Simulated] To: ${params.to} | Subject: ${params.subject}`);
    return { sent: true, mode: 'simulated' };
  }

  await transporter.sendMail({
    from: env.EMAIL_FROM,
    to: params.to,
    subject: params.subject,
    html: params.html,
  });
  return { sent: true, mode: 'smtp' };
}

function formatE164Phone(raw: string): string {
  const cleaned = raw.replace(/[\s()-]/g, '');
  if (cleaned.startsWith('+')) return cleaned;
  if (/^[6-9]\d{9}$/.test(cleaned)) return `+91${cleaned}`;
  if (/^91[6-9]\d{9}$/.test(cleaned)) return `+${cleaned}`;
  return cleaned;
}

export async function sendSms(params: {
  to: string;
  body: string;
}): Promise<{ sent: boolean; mode: 'twilio' | 'simulated' }> {
  const toNumber = formatE164Phone(params.to || '');
  const fromNumber = formatE164Phone(env.TWILIO_PHONE_NUMBER || '');

  if (!env.TWILIO_ACCOUNT_SID || !env.TWILIO_AUTH_TOKEN || !fromNumber || !toNumber) {
    console.log(`[SMS Simulated] To: ${params.to} | Body: ${params.body}`);
    return { sent: true, mode: 'simulated' };
  }

  // Dynamic import so Twilio remains completely optional
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const twilio = require('twilio');
    const client = twilio(env.TWILIO_ACCOUNT_SID.trim(), env.TWILIO_AUTH_TOKEN.trim());
    await client.messages.create({
      from: fromNumber,
      to: toNumber,
      body: params.body,
    });
    return { sent: true, mode: 'twilio' };
  } catch (err) {
    console.error('Twilio SMS error:', err);
    return { sent: false, mode: 'twilio' };
  }
}
