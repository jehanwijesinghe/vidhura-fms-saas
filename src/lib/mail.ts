import nodemailer from 'nodemailer';

export function getTransport() {
  const host = process.env.SMTP_HOST || 'localhost';
  const port = Number(process.env.SMTP_PORT || 1025);
  const user = process.env.SMTP_USER || '';
  const pass = process.env.SMTP_PASS || '';
  return nodemailer.createTransport({ host, port, auth: user ? { user, pass } : undefined });
}

export async function sendInvoiceEmail(to: string, subject: string, html: string, attachment?: { filename: string; content: Buffer; }) {
  const from = process.env.SMTP_FROM || 'invoices@vidhura.local';
  const transporter = getTransport();
  await transporter.sendMail({ from, to, subject, html, attachments: attachment ? [attachment] : undefined });
}
