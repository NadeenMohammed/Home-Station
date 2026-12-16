import crypto from 'crypto';
import { prisma } from './prisma.js';

export interface PaymobConfig {
  enabled: boolean;
  ready: boolean;
  environment: 'test' | 'live';
  apiKey: string;
  secretKey: string;
  publicKey: string;
  hmacSecret: string;
  cardIntegrationId: number | null;
  walletIntegrationId: number | null;
  cardEnabled: boolean;
  walletEnabled: boolean;
  missingFields: string[];
}

function parsePositiveInt(val?: string | null): number | null {
  if (!val) return null;
  const n = Number(val.trim());
  return Number.isInteger(n) && n > 0 ? n : null;
}

export async function loadPaymobConfig(): Promise<PaymobConfig> {
  const rows = await prisma.storeSetting.findMany({
    where: {
      key: {
        in: [
          'paymob_enabled',
          'paymob_mode',
          'paymob_environment',
          'paymob_api_key',
          'paymob_secret_key',
          'paymob_public_key',
          'paymob_hmac_secret',
          'paymob_integration_id',
          'paymob_card_integration_id',
          'paymob_wallet_integration_id',
        ],
      },
    },
  });

  const s: Record<string, string> = {};
  for (const r of rows) s[r.key] = r.value;

  const envMode = (process.env.PAYMOB_ENVIRONMENT || s.paymob_environment || s.paymob_mode || 'test').toLowerCase();
  const environment: 'test' | 'live' = envMode === 'live' ? 'live' : 'test';

  const apiKey = (process.env.PAYMOB_API_KEY || s.paymob_api_key || '').trim();
  const secretKey = (process.env.PAYMOB_SECRET_KEY || s.paymob_secret_key || '').trim();
  const publicKey = (process.env.PAYMOB_PUBLIC_KEY || s.paymob_public_key || '').trim();
  const hmacSecret = (process.env.PAYMOB_HMAC_SECRET || s.paymob_hmac_secret || '').trim();

  const cardIntegrationId = parsePositiveInt(
    process.env.PAYMOB_CARD_INTEGRATION_ID || s.paymob_card_integration_id || s.paymob_integration_id
  );
  const walletIntegrationId = parsePositiveInt(
    process.env.PAYMOB_WALLET_INTEGRATION_ID || s.paymob_wallet_integration_id
  );

  const missingFields: string[] = [];
  if (!secretKey) missingFields.push('PAYMOB_SECRET_KEY');
  if (!publicKey) missingFields.push('PAYMOB_PUBLIC_KEY');
  if (!hmacSecret) missingFields.push('PAYMOB_HMAC_SECRET');
  if (!cardIntegrationId && !walletIntegrationId) missingFields.push('PAYMOB_CARD_INTEGRATION_ID');

  const enabled = s.paymob_enabled === 'true';
  const ready = enabled && missingFields.length === 0;

  return {
    enabled,
    ready,
    environment,
    apiKey,
    secretKey,
    publicKey,
    hmacSecret,
    cardIntegrationId,
    walletIntegrationId,
    cardEnabled: Boolean(cardIntegrationId),
    walletEnabled: Boolean(walletIntegrationId),
    missingFields,
  };
}

/**
 * Verifies Paymob transaction callback HMAC using SHA-512 and timing-safe comparison.
 */
export function verifyPaymobHmac(
  obj: Record<string, any>,
  receivedHmac: string,
  hmacSecret: string
): boolean {
  if (!obj || !receivedHmac || !hmacSecret) return false;

  const concatenated = [
    obj.amount_cents,
    obj.created_at,
    obj.currency,
    obj.error_occured,
    obj.has_parent_transaction,
    obj.id,
    obj.integration_id,
    obj.is_3d_secure,
    obj.is_auth,
    obj.is_capture,
    obj.is_refunded,
    obj.is_standalone_payment,
    obj.is_voided,
    obj.order?.id,
    obj.owner,
    obj.pending,
    obj.source_data?.pan,
    obj.source_data?.sub_type,
    obj.source_data?.type,
    obj.success,
  ]
    .map((v) => (v === undefined || v === null ? '' : String(v)))
    .join('');

  const expectedHex = crypto
    .createHmac('sha512', hmacSecret)
    .update(concatenated)
    .digest('hex')
    .toLowerCase();

  const receivedClean = receivedHmac.trim().toLowerCase();
  if (expectedHex.length !== receivedClean.length) return false;

  return crypto.timingSafeEqual(Buffer.from(expectedHex, 'utf8'), Buffer.from(receivedClean, 'utf8'));
}

export async function createPaymobIntention(params: {
  orderNumber: string;
  totalEgp: number;
  customerName: string;
  customerEmail?: string | null;
  customerPhone: string;
  city: string;
  governorate: string;
  detailedAddress: string;
  items: Array<{ name: string; unitPrice: number; quantity: number }>;
  origin: string;
  preferredMethod?: 'CARD' | 'WALLET';
}) {
  const cfg = await loadPaymobConfig();
  if (!cfg.ready) {
    throw new Error(
      `Paymob is not activated or missing configuration: ${cfg.missingFields.join(', ') || 'disabled'}`
    );
  }

  const paymentMethods: number[] = [];
  if (params.preferredMethod === 'WALLET' && cfg.walletIntegrationId) {
    paymentMethods.push(cfg.walletIntegrationId);
  } else {
    if (cfg.cardIntegrationId) paymentMethods.push(cfg.cardIntegrationId);
    if (cfg.walletIntegrationId) paymentMethods.push(cfg.walletIntegrationId);
  }

  const amountCents = Math.round(params.totalEgp * 100);
  const nameParts = params.customerName.trim().split(/\s+/);
  const firstName = nameParts[0] || 'Customer';
  const lastName = nameParts.slice(1).join(' ') || 'HomeStation';

  const cleanOrigin = params.origin.replace(/\/+$/, '');
  const notificationUrl = `${cleanOrigin}/api/payments/paymob/callback`;
  const redirectionUrl = `${cleanOrigin}/order-confirmation/${encodeURIComponent(params.orderNumber)}?gateway=paymob`;

  const body = {
    amount: amountCents,
    currency: 'EGP',
    payment_methods: paymentMethods,
    items: params.items.map((it) => ({
      name: it.name.slice(0, 120),
      amount: Math.round(it.unitPrice * 100),
      description: 'Home Station Bedding & Linens',
      quantity: it.quantity,
    })),
    billing_data: {
      apartment: 'NA',
      first_name: firstName,
      last_name: lastName,
      street: params.detailedAddress.slice(0, 200) || 'NA',
      building: 'NA',
      phone_number: params.customerPhone,
      city: params.city || params.governorate,
      country: 'EG',
      email: params.customerEmail || 'orders@homestation-eg.com',
      floor: 'NA',
      state: params.governorate,
    },
    special_reference: params.orderNumber,
    notification_url: notificationUrl,
    redirection_url: redirectionUrl,
  };

  const res = await fetch('https://accept.paymob.com/v1/intention/', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Token ${cfg.secretKey}`,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    console.error('[Paymob Intention] API error:', res.status, errText.slice(0, 300));
    throw new Error(`Paymob Intention API returned HTTP ${res.status}`);
  }

  const data = (await res.json()) as { id: string; client_secret: string };
  if (!data.client_secret) {
    throw new Error('Paymob Intention response missing client_secret');
  }

  const checkoutUrl = `https://accept.paymob.com/unifiedcheckout/?publicKey=${encodeURIComponent(
    cfg.publicKey
  )}&clientSecret=${encodeURIComponent(data.client_secret)}`;

  return {
    intentionId: data.id,
    clientSecret: data.client_secret,
    checkoutUrl,
    amountCents,
  };
}
