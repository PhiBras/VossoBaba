import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

export async function sendPasswordReset(email, resetUrl) {
  if (!env.SMTP_HOST || !env.SMTP_USER || !env.SMTP_PASS) {
    console.info(`[VossoBaba] Link de redefinição para ${email}: ${resetUrl}`);
    return;
  }

  const transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT || 587,
    secure: false,
    auth: { user: env.SMTP_USER, pass: env.SMTP_PASS }
  });

  await transporter.sendMail({
    from: env.MAIL_FROM || 'VossoBaba <nao-responda@vossobaba.app>',
    to: email,
    subject: 'Redefinição de senha — VossoBaba',
    text: `Use este link para redefinir sua senha: ${resetUrl}`,
    html: `<p>Use este link para redefinir sua senha:</p><p><a href="${resetUrl}">${resetUrl}</a></p>`
  });
}
