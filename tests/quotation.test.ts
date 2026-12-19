import { describe, it, expect } from 'vitest';
import { computeQuotationTotals } from '../server/api/hotel-quotations/index.js';
import { generateQuotationPdfBuffer } from '../server/api/_lib/quotationPdf.js';

describe('Hotel Quotation Calculations & PDF Generation', () => {
  it('computes subtotal, item discounts, additional charges, tax, and grand total accurately', () => {
    const res = computeQuotationTotals(
      [
        { name: 'Hotel Bed Sheets', quantity: 100, unitPrice: 500, discount: 2000 },
        { name: 'Bath Towels', quantity: 200, unitPrice: 150, discount: 0 },
      ],
      1500,
      14
    );

    // Gross: 50,000 + 30,000 = 80,000
    expect(res.subtotal).toBe(80000);
    expect(res.discountTotal).toBe(2000);
    // Taxable: 80,000 - 2,000 + 1,500 = 79,500
    // Tax 14%: 11,130
    expect(res.taxAmount).toBe(11130);
    expect(res.grandTotal).toBe(90630);
    expect(res.normalizedItems[0].lineTotal).toBe(48000);
    expect(res.normalizedItems[1].lineTotal).toBe(30000);
  });

  it('generates a valid multi-page Price Quotation PDF buffer', async () => {
    const items = Array.from({ length: 24 }, (_, idx) => ({
      name: `Custom Hospitality Linen Item #${idx + 1}`,
      description: '100% Egyptian Cotton Percale, 300 TC, custom hotel embroidery.',
      quantity: 50,
      unitPrice: 400,
      discount: 0,
      lineTotal: 20000,
      notes: 'Custom specification per hotel standards',
    }));

    const pdf = await generateQuotationPdfBuffer({
      quotationNumber: 'QT-2026-9999',
      revisionNumber: 1,
      status: 'DRAFT',
      quotationDate: new Date('2026-12-19'),
      validUntil: new Date('2027-01-02'),
      requestNumber: 'HMR-2026-0001',
      currency: 'EGP',
      hotelName: 'QA Hospitality Resort',
      contactPerson: 'Nadeen',
      email: 'qa@example.com',
      phone: '+201098336319',
      country: 'Egypt',
      items,
      subtotal: 480000,
      discountTotal: 0,
      additionalCharges: 0,
      taxRate: 0,
      taxAmount: 0,
      grandTotal: 480000,
      paymentTerms: '50% advance, 50% on delivery',
      deliveryTerms: 'Delivery to hotel warehouse',
    });

    expect(Buffer.isBuffer(pdf)).toBe(true);
    expect(pdf.length).toBeGreaterThan(2000);
    expect(pdf.subarray(0, 5).toString('ascii')).toBe('%PDF-');
  });
});
