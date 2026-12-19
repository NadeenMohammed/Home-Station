import nodemailer from 'nodemailer';
import { prisma } from './prisma.js';

export interface EmailSendResult {
  sent: boolean;
  messageId?: string;
  reason?: string;
}

export interface SmtpConfig {
  host: string;
  port: number;
  user: string;
  pass: string;
  from: string;
  ready: boolean;
  source: 'env' | 'db' | 'none';
}

const ORDERS_EMAIL = process.env.ORDERS_EMAIL || 'orders@homestation-eg.com';
const CONTACT_EMAIL = process.env.CONTACT_EMAIL || 'homestation158@gmail.com';
const SITE_URL = (process.env.SITE_URL || 'https://homestation-wine.vercel.app').replace(/\/+$/, '');

export async function loadSmtpConfig(): Promise<SmtpConfig> {
  const envHost = process.env.SMTP_HOST?.trim() || '';
  const envUser = process.env.SMTP_USER?.trim() || '';
  const envPass = process.env.SMTP_PASS?.trim() || '';
  const envPort = Number(process.env.SMTP_PORT || 465);
  const envFrom = process.env.SMTP_FROM?.trim() || '';

  if (envHost && envUser && envPass) {
    return {
      host: envHost,
      port: Number.isFinite(envPort) ? envPort : 465,
      user: envUser,
      pass: envPass,
      from: envFrom || `Home Station <${envUser}>`,
      ready: true,
      source: 'env',
    };
  }

  try {
    const rows = await prisma.storeSetting.findMany({
      where: {
        key: { in: ['smtp_host', 'smtp_port', 'smtp_user', 'smtp_pass', 'smtp_from'] },
      },
    });
    const map: Record<string, string> = {};
    for (const r of rows) map[r.key] = r.value?.trim() || '';

    const host = envHost || map.smtp_host || '';
    const user = envUser || map.smtp_user || '';
    const pass = envPass || map.smtp_pass || '';
    const port = Number(map.smtp_port || envPort || 465);
    const from = envFrom || map.smtp_from || (user ? `Home Station <${user}>` : '');

    return {
      host,
      port: Number.isFinite(port) && port > 0 ? port : 465,
      user,
      pass,
      from,
      ready: Boolean(host && user && pass),
      source: host && user && pass ? 'db' : 'none',
    };
  } catch {
    return {
      host: envHost,
      port: 465,
      user: envUser,
      pass: envPass,
      from: envFrom,
      ready: false,
      source: 'none',
    };
  }
}

async function getTransporter() {
  const cfg = await loadSmtpConfig();
  if (!cfg.ready) return null;
  return {
    cfg,
    transporter: nodemailer.createTransport({
      host: cfg.host,
      port: cfg.port,
      secure: cfg.port === 465,
      auth: { user: cfg.user, pass: cfg.pass },
    }),
  };
}

export async function verifySmtpConnection(): Promise<{ ok: boolean; message: string }> {
  const result = await getTransporter();
  if (!result) {
    return {
      ok: false,
      message: 'Missing SMTP Host, SMTP User, or SMTP Password / App Password.',
    };
  }
  try {
    await result.transporter.verify();
    return { ok: true, message: `Connected to ${result.cfg.host}:${result.cfg.port} as ${result.cfg.user}` };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'SMTP verification failed',
    };
  }
}

function escapeHtml(val: unknown): string {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function wrapBrandedLayout(title: string, bodyHtml: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:24px;background-color:#F8F5EF;font-family:'Plus Jakarta Sans',Arial,sans-serif;color:#282522;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:640px;margin:0 auto;background:#FFFFFF;border-radius:16px;overflow:hidden;border:1px solid #C8B79E;">
    <tr>
      <td style="background:#0D1B4C;padding:24px 28px;border-bottom:4px solid #D99B26;">
        <h1 style="margin:0;font-size:20px;color:#FFFFFF;letter-spacing:0.5px;">HOME STATION</h1>
        <p style="margin:4px 0 0;font-size:12px;color:#D99B26;text-transform:uppercase;letter-spacing:1.5px;">${escapeHtml(title)}</p>
      </td>
    </tr>
    <tr>
      <td style="padding:28px;">
        ${bodyHtml}
      </td>
    </tr>
    <tr>
      <td style="background:#EEE6D9;padding:18px 28px;font-size:12px;color:#282522;text-align:center;">
        <p style="margin:0 0 6px;">Home Station — Bedding &amp; Home Textiles</p>
        <p style="margin:0;">
          <a href="${SITE_URL}" style="color:#0D1B4C;font-weight:bold;text-decoration:none;">Visit Store</a>
          &nbsp;•&nbsp;
          <a href="${SITE_URL}/track-order" style="color:#0D1B4C;font-weight:bold;text-decoration:none;">Track Order</a>
          &nbsp;•&nbsp;
          WhatsApp: 01098336319
        </p>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

async function sendMailSafe(opts: {
  to: string;
  subject: string;
  html: string;
  replyTo?: string;
  attachments?: Array<{ filename: string; content: Buffer; contentType?: string }>;
}): Promise<EmailSendResult> {
  const conn = await getTransporter();
  if (!conn) {
    console.warn(`[Email] SMTP not configured (SMTP_HOST/SMTP_USER/SMTP_PASS missing). Skipped: "${opts.subject}" -> ${opts.to}`);
    return { sent: false, reason: 'SMTP_NOT_CONFIGURED' };
  }

  try {
    const info = await conn.transporter.sendMail({
      from: conn.cfg.from,
      to: opts.to,
      replyTo: opts.replyTo,
      subject: opts.subject,
      html: opts.html,
      attachments: opts.attachments,
    });
    console.log(`[Email] Sent "${opts.subject}" to ${opts.to} (${info.messageId})`);
    return { sent: true, messageId: info.messageId };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`[Email] Failed sending "${opts.subject}" to ${opts.to}:`, msg);
    return { sent: false, reason: msg };
  }
}

type NumericLike = number | string | { toString(): string };

export interface OrderEmailPayload {
  orderNumber: string;
  customerName: string;
  customerEmail?: string | null;
  customerPhone: string;
  governorate: string;
  city: string;
  detailedAddress: string;
  paymentMethod: string;
  paymentStatus: string;
  status: string;
  subtotal: NumericLike;
  discountAmount?: NumericLike;
  shippingFee: NumericLike;
  total: NumericLike;
  items: Array<{
    productName: string;
    variantLabel?: string | null;
    quantity: number;
    unitPrice: NumericLike;
    lineTotal: NumericLike;
  }>;
}

function renderOrderSummaryHtml(order: OrderEmailPayload): string {
  const rows = order.items
    .map(
      (item) => `
      <tr>
        <td style="padding:10px 8px;border-bottom:1px solid #EEE6D9;font-size:13px;">
          <strong>${escapeHtml(item.productName)}</strong>
          ${item.variantLabel ? `<br><span style="color:#6B7280;font-size:11px;">${escapeHtml(item.variantLabel)}</span>` : ''}
        </td>
        <td style="padding:10px 8px;border-bottom:1px solid #EEE6D9;text-align:center;font-size:13px;">${item.quantity}</td>
        <td style="padding:10px 8px;border-bottom:1px solid #EEE6D9;text-align:right;font-size:13px;">${Number(item.unitPrice).toLocaleString()} EGP</td>
        <td style="padding:10px 8px;border-bottom:1px solid #EEE6D9;text-align:right;font-size:13px;font-weight:bold;">${Number(item.lineTotal).toLocaleString()} EGP</td>
      </tr>`
    )
    .join('');

  return `
    <p style="margin:0 0 14px;font-size:14px;">
      <strong>Order Number:</strong> <span style="color:#0D1B4C;">${escapeHtml(order.orderNumber)}</span><br>
      <strong>Status:</strong> ${escapeHtml(order.status)}<br>
      <strong>Payment Method:</strong> ${escapeHtml(order.paymentMethod)} (${escapeHtml(order.paymentStatus)})
    </p>
    <div style="background:#F8F5EF;padding:14px;border-radius:10px;margin-bottom:18px;font-size:13px;">
      <strong>Customer &amp; Delivery Address</strong><br>
      ${escapeHtml(order.customerName)} — ${escapeHtml(order.customerPhone)}<br>
      ${order.customerEmail ? `${escapeHtml(order.customerEmail)}<br>` : ''}
      ${escapeHtml(order.detailedAddress)}, ${escapeHtml(order.city)}, ${escapeHtml(order.governorate)}
    </div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;margin-bottom:16px;">
      <thead>
        <tr style="background:#0D1B4C;color:#FFFFFF;font-size:12px;">
          <th style="padding:9px 8px;text-align:left;">Product</th>
          <th style="padding:9px 8px;text-align:center;">Qty</th>
          <th style="padding:9px 8px;text-align:right;">Price</th>
          <th style="padding:9px 8px;text-align:right;">Total</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="font-size:13px;">
      <tr><td style="padding:4px 0;color:#6B7280;">Subtotal</td><td style="text-align:right;">${Number(order.subtotal).toLocaleString()} EGP</td></tr>
      ${Number(order.discountAmount || 0) > 0 ? `<tr><td style="padding:4px 0;color:#059669;">Discount</td><td style="text-align:right;color:#059669;">-${Number(order.discountAmount).toLocaleString()} EGP</td></tr>` : ''}
      <tr><td style="padding:4px 0;color:#6B7280;">Shipping</td><td style="text-align:right;">${Number(order.shippingFee) === 0 ? 'Free' : `${Number(order.shippingFee).toLocaleString()} EGP`}</td></tr>
      <tr><td style="padding:10px 0 0;font-size:16px;font-weight:bold;color:#0D1B4C;border-top:2px solid #EEE6D9;">Total</td><td style="padding:10px 0 0;text-align:right;font-size:16px;font-weight:bold;color:#0D1B4C;border-top:2px solid #EEE6D9;">${Number(order.total).toLocaleString()} EGP</td></tr>
    </table>
    <p style="margin:20px 0 0;text-align:center;">
      <a href="${SITE_URL}/track-order?order=${encodeURIComponent(order.orderNumber)}" style="display:inline-block;padding:12px 24px;background:#D99B26;color:#0D1B4C;font-weight:bold;font-size:13px;border-radius:999px;text-decoration:none;">Track Order Status</a>
    </p>`;
}

export async function sendOrderEmails(order: OrderEmailPayload): Promise<{
  adminResult: EmailSendResult;
  customerResult?: EmailSendResult;
}> {
  const adminHtml = wrapBrandedLayout(
    `New Order Received — ${order.orderNumber}`,
    `<p style="margin:0 0 12px;font-size:14px;">A new order has been placed on Home Station.</p>${renderOrderSummaryHtml(order)}`
  );

  const adminResult = await sendMailSafe({
    to: ORDERS_EMAIL,
    replyTo: order.customerEmail || undefined,
    subject: `[Home Station] New Order ${order.orderNumber} — ${Number(order.total).toLocaleString()} EGP`,
    html: adminHtml,
  });

  let customerResult: EmailSendResult | undefined;
  if (order.customerEmail) {
    const custHtml = wrapBrandedLayout(
      `Order Confirmation — ${order.orderNumber}`,
      `<p style="margin:0 0 12px;font-size:14px;">Dear ${escapeHtml(order.customerName)}, thank you for shopping with Home Station! We have received your order and will keep you updated.</p>${renderOrderSummaryHtml(order)}`
    );
    customerResult = await sendMailSafe({
      to: order.customerEmail,
      subject: `Home Station Order Confirmation — ${order.orderNumber}`,
      html: custHtml,
    });
  }

  return { adminResult, customerResult };
}

export async function sendOrderStatusEmail(order: OrderEmailPayload): Promise<EmailSendResult | null> {
  if (!order.customerEmail) return null;
  const html = wrapBrandedLayout(
    `Order Update — ${order.orderNumber}`,
    `<p style="margin:0 0 12px;font-size:14px;">Dear ${escapeHtml(order.customerName)}, your order <strong>${escapeHtml(order.orderNumber)}</strong> status has been updated to <strong>${escapeHtml(order.status)}</strong>.</p>${renderOrderSummaryHtml(order)}`
  );
  return sendMailSafe({
    to: order.customerEmail,
    subject: `Home Station Order ${order.orderNumber} — ${order.status}`,
    html,
  });
}

export async function sendContactEmails(contact: {
  fullName: string;
  email: string;
  phone?: string | null;
  orderNumber?: string | null;
  subject: string;
  message: string;
}): Promise<{
  adminResult: EmailSendResult;
  customerResult: EmailSendResult;
}> {
  const adminHtml = wrapBrandedLayout(
    'New Customer Contact Message',
    `<div style="font-size:14px;line-height:1.6;">
      <p><strong>From:</strong> ${escapeHtml(contact.fullName)} (${escapeHtml(contact.email)})</p>
      ${contact.phone ? `<p><strong>Phone:</strong> ${escapeHtml(contact.phone)}</p>` : ''}
      ${contact.orderNumber ? `<p><strong>Order Number:</strong> ${escapeHtml(contact.orderNumber)}</p>` : ''}
      <p><strong>Subject:</strong> ${escapeHtml(contact.subject)}</p>
      <div style="background:#F8F5EF;padding:14px;border-radius:10px;border:1px solid #EEE6D9;white-space:pre-wrap;">${escapeHtml(contact.message)}</div>
    </div>`
  );

  const adminResult = await sendMailSafe({
    to: CONTACT_EMAIL,
    replyTo: contact.email,
    subject: `[Contact Form] ${contact.subject} — ${contact.fullName}`,
    html: adminHtml,
  });

  const customerHtml = wrapBrandedLayout(
    'We Received Your Message',
    `<p style="font-size:14px;line-height:1.6;">Dear ${escapeHtml(contact.fullName)},<br><br>Thank you for contacting Home Station. We have received your inquiry regarding <strong>"${escapeHtml(contact.subject)}"</strong> and our support team will reply to you shortly.<br><br>You can also reach us directly on WhatsApp at <strong>01098336319</strong>.</p>`
  );

  const customerResult = await sendMailSafe({
    to: contact.email,
    subject: `Home Station — We received your message (${contact.subject})`,
    html: customerHtml,
  });

  return { adminResult, customerResult };
}

export async function sendHotelRequestEmails(reqData: {
  requestNumber: string;
  hotelName: string;
  contactPerson: string;
  email: string;
  phone: string;
  country: string;
  website?: string | null;
  selectedCategories: string[];
  selectedProducts: string[];
  specifications?: string | null;
  attachmentCount: number;
}): Promise<{
  adminResult: EmailSendResult;
  customerResult: EmailSendResult;
}> {
  const businessEmail =
    process.env.HOTEL_INQUIRIES_EMAIL || process.env.CONTACT_EMAIL || 'homestation158@gmail.com';

  const adminHtml = wrapBrandedLayout(
    `New Hotel Manufacturing Request — ${reqData.requestNumber}`,
    `<div style="font-size:14px;line-height:1.65;">
      <p><strong>Request #:</strong> ${escapeHtml(reqData.requestNumber)}</p>
      <p><strong>Hotel / Company:</strong> ${escapeHtml(reqData.hotelName)}</p>
      <p><strong>Contact Person:</strong> ${escapeHtml(reqData.contactPerson)}</p>
      <p><strong>Email:</strong> ${escapeHtml(reqData.email)}</p>
      <p><strong>Phone:</strong> ${escapeHtml(reqData.phone)}</p>
      <p><strong>Country:</strong> ${escapeHtml(reqData.country)}</p>
      ${reqData.website ? `<p><strong>Website:</strong> ${escapeHtml(reqData.website)}</p>` : ''}
      <p><strong>Selected Categories:</strong> ${escapeHtml(reqData.selectedCategories.join(', ') || 'None')}</p>
      <p><strong>Selected Products:</strong> ${escapeHtml(reqData.selectedProducts.join(', ') || 'None')}</p>
      <p><strong>Attachments:</strong> ${reqData.attachmentCount} file(s)</p>
      ${
        reqData.specifications
          ? `<div style="background:#F8F5EF;padding:14px;border-radius:10px;border:1px solid #EEE6D9;white-space:pre-wrap;margin-top:10px;"><strong>Specifications:</strong><br>${escapeHtml(reqData.specifications)}</div>`
          : ''
      }
    </div>`
  );

  const adminResult = await sendMailSafe({
    to: businessEmail,
    replyTo: reqData.email,
    subject: `[Hotel B2B Request] ${reqData.hotelName} (${reqData.requestNumber})`,
    html: adminHtml,
  });

  const customerHtml = wrapBrandedLayout(
    'Hotel Manufacturing Request Received',
    `<p style="font-size:14px;line-height:1.65;">Dear ${escapeHtml(reqData.contactPerson)},<br><br>Thank you for your inquiry on behalf of <strong>${escapeHtml(reqData.hotelName)}</strong>. Your manufacturing request (<strong>${escapeHtml(reqData.requestNumber)}</strong>) has been successfully submitted.<br><br>Our hospitality textiles team will review your requirements and contact you shortly.</p>`
  );

  const customerResult = await sendMailSafe({
    to: reqData.email,
    subject: `Home Station — Hotel Manufacturing Request Received (${reqData.requestNumber})`,
    html: customerHtml,
  });

  return { adminResult, customerResult };
}

export async function sendHotelQuotationEmail(opts: {
  to: string;
  subject: string;
  message: string;
  quotationNumber: string;
  pdfBuffer: Buffer;
}): Promise<EmailSendResult> {
  const bodyHtml = `<div style="font-size:14px;line-height:1.7;white-space:pre-wrap;">${escapeHtml(opts.message)}</div>`;
  const html = wrapBrandedLayout(`Price Quotation ${opts.quotationNumber}`, bodyHtml);
  return sendMailSafe({
    to: opts.to,
    subject: opts.subject,
    html,
    attachments: [
      {
        filename: `${opts.quotationNumber}.pdf`,
        content: opts.pdfBuffer,
        contentType: 'application/pdf',
      },
    ],
  });
}
