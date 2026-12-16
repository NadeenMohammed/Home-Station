import { describe, it, expect } from 'vitest';
import crypto from 'crypto';
import { verifyPaymobHmac } from '../server/api/_lib/paymob';

describe('Paymob HMAC SHA-512 verification', () => {
  const secret = 'test_hmac_secret_123456';

  const sampleTx = {
    id: 987654321,
    pending: false,
    amount_cents: 349000,
    success: true,
    is_auth: false,
    is_capture: false,
    is_standalone_payment: true,
    is_voided: false,
    is_refunded: false,
    is_3d_secure: true,
    integration_id: 4123456,
    has_parent_transaction: false,
    order: { id: 123456 },
    created_at: '2026-12-16T12:00:00.000000',
    currency: 'EGP',
    error_occured: false,
    owner: 894385,
    source_data: {
      pan: '2346',
      sub_type: 'MasterCard',
      type: 'card',
    },
  };

  function computeHmac(obj: Record<string, any>, key: string) {
    const str = [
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
    return crypto.createHmac('sha512', key).update(str).digest('hex');
  }

  it('verifies a valid Paymob SHA-512 HMAC signature', () => {
    const hmac = computeHmac(sampleTx, secret);
    expect(verifyPaymobHmac(sampleTx, hmac, secret)).toBe(true);
  });

  it('rejects a tampered transaction amount', () => {
    const hmac = computeHmac(sampleTx, secret);
    const tampered = { ...sampleTx, amount_cents: 100 };
    expect(verifyPaymobHmac(tampered, hmac, secret)).toBe(false);
  });

  it('rejects an invalid HMAC signature or missing secret', () => {
    expect(verifyPaymobHmac(sampleTx, 'deadbeef'.repeat(16), secret)).toBe(false);
    expect(verifyPaymobHmac(sampleTx, computeHmac(sampleTx, secret), '')).toBe(false);
  });
});
