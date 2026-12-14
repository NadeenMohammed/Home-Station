import { describe, it, expect } from 'vitest';
import {
  checkoutInputSchema,
  couponInputSchema,
  loginSchema,
  productInputSchema,
  registerSchema,
} from '../server/api/_lib/validation';
import { translations } from '../src/i18n/translations';

describe('Home Station Validation & Bilingual Schemas', () => {
  it('validates login and register schemas', () => {
    expect(loginSchema.safeParse({ email: 'homestation158@gmail.com', password: 'password123' }).success).toBe(true);
    expect(loginSchema.safeParse({ email: 'bad-email', password: '123' }).success).toBe(false);
    expect(
      registerSchema.safeParse({
        name: 'Nadia Hassan',
        email: 'nadia@example.com',
        phone: '01012345678',
        password: 'Password@2026',
      }).success
    ).toBe(true);
  });

  it('validates checkout payload and rejects missing required delivery fields', () => {
    const valid = checkoutInputSchema.safeParse({
      customerName: 'Omar Tarek',
      customerPhone: '01198765432',
      governorate: 'Cairo',
      city: 'New Cairo',
      detailedAddress: 'Fifth Settlement, District 3, Villa 14',
      paymentMethod: 'COD',
    });
    expect(valid.success).toBe(true);

    const invalid = checkoutInputSchema.safeParse({
      customerName: 'A',
      customerPhone: '123',
      governorate: '',
      city: '',
      detailedAddress: '',
    });
    expect(invalid.success).toBe(false);
  });

  it('validates product creation with bilingual fields and variants', () => {
    const res = productInputSchema.safeParse({
      slug: 'test-egyptian-sheet',
      sku: 'HS-TEST-01',
      categoryId: 1,
      regularPrice: 1990,
      nameEn: 'Royal Cotton Sheet',
      nameAr: 'طقم ملاية قطن',
      variants: [
        {
          sku: 'HS-TEST-01-KG',
          size: 'King',
          price: 1990,
          stockQuantity: 10,
          isDefault: true,
        },
      ],
    });
    expect(res.success).toBe(true);
  });

  it('normalizes coupon code to uppercase', () => {
    const res = couponInputSchema.safeParse({
      code: ' welcome10 ',
      discountType: 'PERCENTAGE',
      discountValue: 10,
    });
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.code).toBe('WELCOME10');
    }
  });

  it('provides complete English and Arabic translation dictionaries', () => {
    expect(translations.en.brandName).toBe('Home Station');
    expect(translations.ar.brandName).toBe('هوم ستيشن');
    expect(Object.keys(translations.en.nav)).toEqual(Object.keys(translations.ar.nav));
    expect(Object.keys(translations.en.admin)).toEqual(Object.keys(translations.ar.admin));
  });
});
