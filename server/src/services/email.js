import nodemailer from 'nodemailer';
import { env } from '../config/env.js';
import { Registration } from '../models/Registration.js';
import { confirmationUrl, createQrBuffer } from './ticket.js';

export const usesSmtp = Boolean(env.smtp.host);

const transport = usesSmtp
  ? nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.port === 465,
      auth: env.smtp.user ? { user: env.smtp.user, pass: env.smtp.pass } : undefined,
    })
  : nodemailer.createTransport({ jsonTransport: true }); // builds the mail without sending it

// User input goes into HTML, so it must be escaped.
const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/**
 * Called after the HTTP response is sent. A mail server problem must not
 * lose a registration, so failures are only recorded.
 */
export async function sendConfirmationEmail(event, registration) {
  let emailStatus = usesSmtp ? 'sent' : 'logged';
  try {
    const link = confirmationUrl(registration.registrationId);
    const where = event.mode === 'online'
      ? event.onlineLink ? `Join link: ${event.onlineLink}` : 'Online event'
      : event.venue;

    await transport.sendMail({
      from: env.smtp.from,
      to: registration.email,
      subject: `You're registered: ${event.name}`,
      html: `
        <div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#111827">
          <h2>Registration confirmed</h2>
          <p>Hi ${escapeHtml(registration.name)}, your seat for <b>${escapeHtml(event.name)}</b> is booked.</p>
          <p>
            <b>Registration ID:</b> ${registration.registrationId}<br>
            <b>Ticket:</b> ${escapeHtml(registration.ticketCategoryName)}<br>
            <b>When:</b> ${event.date}, ${event.startTime} to ${event.endTime}<br>
            <b>Where:</b> ${escapeHtml(where)}
          </p>
          <p><img src="cid:ticket-qr" width="180" alt="Ticket QR code"></p>
          <p><a href="${link}">View your registration and download the ticket</a></p>
        </div>`,
      attachments: [
        { filename: 'ticket-qr.png', content: await createQrBuffer(registration.registrationId), cid: 'ticket-qr' },
      ],
    });
    if (!usesSmtp && !env.isTest) console.log(`[email not sent, SMTP not configured] ${registration.email}: ${link}`);
  } catch (error) {
    emailStatus = 'failed';
    console.error('Confirmation email failed:', error.message);
  }
  await Registration.updateOne({ _id: registration._id }, { emailStatus }).catch(() => {});
}
