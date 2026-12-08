import QRCode from 'qrcode';
import PDFDocument from 'pdfkit';
import { env } from '../config/env.js';

// Scanning the QR opens the confirmation page for this registration.
export const confirmationUrl = (registrationId) => `${env.appUrl}/registration/${registrationId}`;

export const createQrBuffer = (registrationId) =>
  QRCode.toBuffer(confirmationUrl(registrationId), { width: 320, margin: 1 });

export async function writeTicketPdf(res, event, registration) {
  const qr = await createQrBuffer(registration.registrationId);
  const doc = new PDFDocument({ size: 'A5', margin: 40 });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="ticket-${registration.registrationId}.pdf"`);
  doc.pipe(res);

  const color = event.landingPage?.theme?.primaryColor || '#4f46e5';
  doc.rect(0, 0, doc.page.width, 12).fill(color);
  doc.fillColor('#111827').fontSize(20).text(event.name, 40, 50, { align: 'center' });
  doc.moveDown(0.5).fontSize(11).fillColor('#4b5563')
    .text(`${event.date}  |  ${event.startTime} - ${event.endTime}`, { align: 'center' })
    .text(event.mode === 'online' ? 'Online event' : event.venue, { align: 'center' });

  const qrSize = 170;
  doc.moveDown(1.5);
  const qrTop = doc.y;
  doc.image(qr, (doc.page.width - qrSize) / 2, qrTop, { width: qrSize });
  doc.y = qrTop + qrSize + 20;

  doc.fillColor('#111827').fontSize(15).text(registration.name, 40, doc.y, { align: 'center' });
  doc.moveDown(0.3).fontSize(11).fillColor('#4b5563')
    .text(registration.ticketCategoryName, { align: 'center' })
    .moveDown(0.6).font('Courier-Bold').fontSize(13).fillColor(color)
    .text(registration.registrationId, { align: 'center' });

  doc.end();
}
