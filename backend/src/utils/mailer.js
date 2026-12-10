import nodemailer from 'nodemailer';

let transporter = null;
let warnedMissingConfig = false;

export function isMailConfigured() {
  return Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);
}

function getTransporter() {
  if (!isMailConfigured()) return null;
  if (transporter) return transporter;

  const port = Number(process.env.SMTP_PORT || 587);
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port,
    secure: process.env.SMTP_SECURE === 'true' || port === 465,
    auth: {
      user: String(process.env.SMTP_USER || '').trim(),
      pass: String(process.env.SMTP_PASS || '').replace(/\s+/g, ''),
    },
  });
  return transporter;
}

export async function sendMail({ to, subject, text, html }) {
  if (!to) return 'skipped';
  const mailer = getTransporter();
  if (!mailer) {
    if (!warnedMissingConfig) {
      warnedMissingConfig = true;
      console.warn('SMTP is not configured. In-app alerts still fire; emails are skipped.');
    }
    return 'skipped';
  }

  try {
    await mailer.sendMail({
      from: process.env.MAIL_FROM || `"SkillVault" <${process.env.SMTP_USER}>`,
      to,
      subject,
      text,
      html,
    });
    return 'sent';
  } catch (error) {
    console.error('Nodemailer send failed:', error.message);
    return 'failed';
  }
}
