import fs from 'fs';
import path from 'path';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const SOURCE_API = 'https://comfybedeg.com/wp-json/wc/store/v1/products?per_page=100&page=1';
const UPLOAD_DIR = path.resolve(process.cwd(), 'public', 'uploads', 'products');
const BACKUP_PATH = path.resolve(process.cwd(), 'scripts', 'backup-before-comfybed-migration.json');

interface SourceImage {
  id: number;
  src: string;
  name: string;
  alt: string;
}

interface SourceAttribute {
  id: number;
  name: string;
  has_variations: boolean;
  terms: Array<{ id: number; name: string; slug: string }>;
}

interface SourceProduct {
  id: number;
  name: string;
  slug: string;
  type: string;
  sku: string;
  short_description: string;
  description: string;
  on_sale: boolean;
  prices: {
    price: string;
    regular_price: string;
    sale_price: string;
    price_range?: { min_amount: string; max_amount: string } | null;
    currency_minor_unit: number;
  };
  images: SourceImage[];
  categories: Array<{ id: number; name: string; slug: string }>;
  attributes: SourceAttribute[];
  variations: Array<{ id: number; attributes: Array<{ name: string; value: string }> }>;
  is_in_stock: boolean;
}

function stripHtmlAndBranding(html: string): string {
  if (!html) return '';
  return html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&ldquo;|&rdquo;|&quot;/gi, '"')
    .replace(/&rsquo;|&lsquo;|&#8217;/gi, "'")
    .replace(/&times;/gi, '×')
    .replace(/https?:\/\/(www\.)?comfybedeg\.com[^\s]*/gi, '')
    .replace(/comfy\s*bed(\s*eg)?/gi, 'Home Station')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n+/g, '\n')
    .trim();
}

function cleanTitle(name: string): string {
  return name
    .replace(/comfy\s*bed(\s*eg)?/gi, 'Home Station')
    .replace(/\s*\(Copy\)\s*/gi, ' Plus')
    .trim();
}

const AR_TITLE_MAP: Record<string, string> = {
  'towel-set': 'طقم فوط قطن',
  'towel-set-copy': 'طقم فوط قطن بلس',
  'regular-sheet-set': 'طقم ملاية سرير كلاسيك',
  'elastic-sheet-set': 'طقم ملاية بأستيك',
  'face-towel': 'فوطة وجه قطن',
  'hand-towel': 'فوطة يد قطن',
  'bath-towel': 'فوطة حمام قطن',
  'bathrobe': 'روب حمام فاخر',
  'fleece': 'بطانية فليس ناعمة',
  'blanket': 'بطانية شتوية فاخرة',
  'fiber-pillow': 'مخدة فايبر',
  'hollow-pillow': 'مخدة هولو فايبر',
  'memory-foam-pillow': 'مخدة ميموري فوم طبية',
  'microfiber-pillow': 'مخدة مايكروفايبر',
  'decorative-pillow': 'خدادية ديكور',
  'winter-quilt': 'لحاف شتوي',
  'summer-quilt': 'لحاف صيفي خفيف',
  'microfiber-quilt': 'لحاف مايكروفايبر',
  'supreme-quilt': 'لحاف سوبريم فاخر',
  'quilt-cover': 'طقم كفر لحاف',
  'standard-quilt-cover': 'طقم كفر لحاف ستاندرد',
  'premium-quilt-cover': 'طقم كفر لحاف بريميوم',
  'mattress-protector': 'واقي مرتبة ضد الماء',
  'mattress-topper': 'توبير مرتبة فندقي',
  'memory-foam-topper': 'توبير مرتبة ميموري فوم',
};

function toArabicName(slug: string, enTitle: string): string {
  if (AR_TITLE_MAP[slug]) return AR_TITLE_MAP[slug];
  for (const [k, v] of Object.entries(AR_TITLE_MAP)) {
    if (slug.includes(k)) return v;
  }
  return `${enTitle} - هوم ستيشن`;
}

function toArabicDesc(enTitle: string, arTitle: string, shortText: string): string {
  const cleanShort = shortText ? ` (${shortText.replace(/\n/g, ' - ')})` : '';
  return `${arTitle} من هوم ستيشن — مصنوعة بعناية من خامات عالية الجودة لراحة فندقية فائقة ونعومة تدوم طويلاً${cleanShort}.`;
}

const COLOR_HEX_MAP: Record<string, { ar: string; hex: string }> = {
  white: { ar: 'أبيض', hex: '#FFFFFF' },
  'off-white': { ar: 'أوف وايت', hex: '#F8F5EF' },
  'off white': { ar: 'أوف وايت', hex: '#F8F5EF' },
  gray: { ar: 'رمادي', hex: '#9CA3AF' },
  grey: { ar: 'رمادي', hex: '#9CA3AF' },
  beige: { ar: 'بيج', hex: '#C8B79E' },
  navy: { ar: 'كحلي', hex: '#0D1B4C' },
  blue: { ar: 'أزرق', hex: '#2563EB' },
  black: { ar: 'أسود', hex: '#1F2937' },
  brown: { ar: 'بني', hex: '#78350F' },
  pink: { ar: 'وردي', hex: '#F472B6' },
  green: { ar: 'أخضر', hex: '#10B981' },
};

function parsePrice(minorStr: string | undefined, minorUnit = 2): number {
  const n = Number(minorStr || '0');
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.round((n / Math.pow(10, minorUnit)) * 100) / 100;
}

async function downloadImage(url: string, destFilename: string): Promise<{ url: string; sizeBytes: number; mimeType: string } | null> {
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
    });
    if (!res.ok) return null;
    const arrayBuffer = await res.arrayBuffer();
    const buf = Buffer.from(arrayBuffer);
    const destPath = path.join(UPLOAD_DIR, destFilename);
    fs.writeFileSync(destPath, buf);
    const ext = path.extname(destFilename).toLowerCase();
    const mimeType =
      ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
    return {
      url: `/uploads/products/${destFilename}`,
      sizeBytes: buf.length,
      mimeType,
    };
  } catch {
    return null;
  }
}

async function main() {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });

  console.log('1. Creating database backup before migration...');
  const [existingCats, existingProds, existingMedia] = await Promise.all([
    prisma.category.findMany({ include: { translations: true } }),
    prisma.product.findMany({
      include: { translations: true, images: true, variants: true },
    }),
    prisma.mediaAsset.findMany(),
  ]);
  fs.writeFileSync(
    BACKUP_PATH,
    JSON.stringify(
      {
        backedUpAt: new Date().toISOString(),
        categories: existingCats,
        products: existingProds,
        mediaAssets: existingMedia,
      },
      null,
      2
    )
  );
  console.log(`   Backup saved (${existingProds.length} existing products, ${existingCats.length} categories).`);

  console.log('2. Fetching products from source store...');
  const resp = await fetch(SOURCE_API, { headers: { 'User-Agent': 'Mozilla/5.0' } });
  if (!resp.ok) throw new Error(`Source API failed: ${resp.status}`);
  const sourceProducts = (await resp.json()) as SourceProduct[];
  console.log(`   Found ${sourceProducts.length} products on source store.`);

  const catBySlug = new Map(existingCats.map((c) => [c.slug, c]));
  const fallbackCat = existingCats.find((c) => c.parentId === null) || existingCats[0];
  if (!fallbackCat) throw new Error('No categories found in destination database.');

  const existingSlugs = new Set(existingProds.map((p) => p.slug));
  const existingSkus = new Set(existingProds.map((p) => p.sku));
  const existingVariantSkus = new Set(
    existingProds.flatMap((p) => p.variants.map((v) => v.sku))
  );
  const existingMediaUrls = new Set(existingMedia.map((m) => m.url));

  // Cache downloaded images by source URL to avoid duplicate downloads
  const downloadedBySrc = new Map<string, { url: string; sizeBytes: number; mimeType: string }>();

  let importedCount = 0;
  let skippedCount = 0;
  let totalImagesDownloaded = 0;
  let totalMediaCreated = 0;
  const failedProducts: Array<{ name: string; reason: string }> = [];
  const failedImages: string[] = [];

  for (const sp of sourceProducts) {
    const titleEn = cleanTitle(sp.name);
    const slug = sp.slug.toLowerCase().trim();

    if (existingSlugs.has(slug)) {
      console.log(`   [SKIP] Already exists: ${slug}`);
      skippedCount++;
      continue;
    }

    try {
      // Download all product images
      const localImages: Array<{ url: string; altText: string; sortOrder: number; isFeatured: boolean }> = [];
      for (let i = 0; i < (sp.images || []).length; i++) {
        const img = sp.images[i];
        let info = downloadedBySrc.get(img.src);
        if (!info) {
          const urlPath = new URL(img.src).pathname;
          const ext = path.extname(urlPath) || '.jpg';
          const safeSlug = slug.replace(/[^a-z0-9-]/g, '-');
          const filename = `cb-${safeSlug}-${i + 1}${ext}`;
          const dl = await downloadImage(img.src, filename);
          if (!dl) {
            failedImages.push(img.src);
            continue;
          }
          info = dl;
          downloadedBySrc.set(img.src, info);
          totalImagesDownloaded++;

          if (!existingMediaUrls.has(info.url)) {
            await prisma.mediaAsset.create({
              data: {
                fileName: filename,
                url: info.url,
                mimeType: info.mimeType,
                sizeBytes: info.sizeBytes,
              },
            });
            existingMediaUrls.add(info.url);
            totalMediaCreated++;
          }
        }
        localImages.push({
          url: info.url,
          altText: titleEn,
          sortOrder: i,
          isFeatured: i === 0,
        });
      }

      if (localImages.length === 0) {
        localImages.push({
          url: '/uploads/products/aurelia-percale-sheet-set.webp',
          altText: titleEn,
          sortOrder: 0,
          isFeatured: true,
        });
      }

      // Resolve category
      const srcCatSlug = sp.categories?.[0]?.slug || '';
      const matchedCat = catBySlug.get(srcCatSlug) || fallbackCat;
      const categoryId = matchedCat.parentId ?? matchedCat.id;
      const subcategoryId = matchedCat.parentId ? matchedCat.id : null;

      // Resolve prices
      const minorUnit = sp.prices?.currency_minor_unit ?? 2;
      let regPrice = parsePrice(sp.prices?.regular_price, minorUnit);
      let salePrice: number | null = sp.on_sale ? parsePrice(sp.prices?.sale_price, minorUnit) : null;
      if (regPrice <= 0) {
        regPrice = parsePrice(sp.prices?.price, minorUnit) || 500;
      }
      if (salePrice !== null && (salePrice <= 0 || salePrice >= regPrice)) {
        salePrice = null;
      }

      const shortDescEn = stripHtmlAndBranding(sp.short_description);
      const fullDescEn = stripHtmlAndBranding(sp.description) || shortDescEn || titleEn;
      const titleAr = toArabicName(slug, titleEn);
      const shortDescAr = toArabicDesc(titleEn, titleAr, shortDescEn);

      const baseSku = (sp.sku && !existingSkus.has(sp.sku) ? sp.sku : `HS-CB-${sp.id}`).toUpperCase();
      existingSkus.add(baseSku);

      // Build variants from attributes
      const sizeAttr = sp.attributes?.find((a) => /size|weight|dimension/i.test(a.name));
      const colorAttr = sp.attributes?.find((a) => /color/i.test(a.name));

      const sizes = sizeAttr?.terms?.map((t) => t.name) || [null];
      const colors = colorAttr?.terms?.map((t) => t.name) || [null];

      const variantInputs: Array<{
        sku: string;
        size: string | null;
        colorNameEn: string | null;
        colorNameAr: string | null;
        colorHex: string | null;
        price: number;
        salePrice: number | null;
        stockQuantity: number;
        isDefault: boolean;
      }> = [];

      let vIdx = 1;
      for (const sz of sizes.slice(0, 4)) {
        for (const col of colors.slice(0, 4)) {
          let vSku = `${baseSku}-V${vIdx}`;
          while (existingVariantSkus.has(vSku)) {
            vIdx++;
            vSku = `${baseSku}-V${vIdx}`;
          }
          existingVariantSkus.add(vSku);

          const colKey = col ? col.toLowerCase().trim() : '';
          const colMeta = colKey ? COLOR_HEX_MAP[colKey] : undefined;

          variantInputs.push({
            sku: vSku,
            size: sz ? String(sz) : null,
            colorNameEn: col ? String(col) : null,
            colorNameAr: col ? colMeta?.ar || String(col) : null,
            colorHex: col ? colMeta?.hex || '#C8B79E' : null,
            price: regPrice,
            salePrice,
            stockQuantity: sp.is_in_stock ? 15 : 0,
            isDefault: variantInputs.length === 0,
          });
          vIdx++;
        }
      }

      const specsEn: Record<string, string> = {};
      for (const attr of sp.attributes || []) {
        if (attr.terms?.length) {
          specsEn[attr.name] = attr.terms.map((t) => t.name).join(', ');
        }
      }

      const created = await prisma.product.create({
        data: {
          slug,
          sku: baseSku,
          categoryId,
          subcategoryId,
          regularPrice: regPrice,
          salePrice,
          status: 'PUBLISHED',
          isFeatured: importedCount < 8,
          isBestSeller: importedCount < 4,
          isNewArrival: true,
          lowStockThreshold: 5,
          translations: {
            create: [
              {
                locale: 'en',
                name: titleEn,
                shortDescription: shortDescEn || titleEn,
                fullDescription: fullDescEn,
                specifications: Object.keys(specsEn).length ? JSON.stringify(specsEn) : null,
                seoTitle: `${titleEn} | Home Station`,
                seoDescription: (shortDescEn || fullDescEn).slice(0, 300),
              },
              {
                locale: 'ar',
                name: titleAr,
                shortDescription: shortDescAr,
                fullDescription: shortDescAr,
                specifications: Object.keys(specsEn).length ? JSON.stringify(specsEn) : null,
                seoTitle: `${titleAr} | هوم ستيشن`,
                seoDescription: shortDescAr.slice(0, 300),
              },
            ],
          },
          images: {
            create: localImages,
          },
          variants: {
            create: variantInputs,
          },
        },
        include: { variants: true },
      });

      if (created.variants.length > 0) {
        await prisma.$transaction(
          created.variants.map((v) =>
            prisma.inventory.create({
              data: {
                productId: created.id,
                variantId: v.id,
                quantityOnHand: v.stockQuantity,
                lowStockThreshold: 5,
                movements: {
                  create: {
                    changeAmount: v.stockQuantity,
                    previousQty: 0,
                    newQty: v.stockQuantity,
                    reason: 'INITIAL_STOCK',
                    referenceType: 'MIGRATION',
                    note: 'Migrated catalog product',
                  },
                },
              },
            })
          )
        );
      }

      existingSlugs.add(slug);
      importedCount++;
      console.log(`   [OK] Imported (${importedCount}): ${titleEn} -> ${matchedCat.slug} (${localImages.length} imgs, ${variantInputs.length} variants)`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      failedProducts.push({ name: titleEn, reason: msg });
      console.error(`   [FAIL] ${titleEn}: ${msg}`);
    }
  }

  console.log('\n=== MIGRATION AUDIT REPORT ===');
  console.log(`Source Products Found: ${sourceProducts.length}`);
  console.log(`Products Imported: ${importedCount}`);
  console.log(`Products Skipped (already exist): ${skippedCount}`);
  console.log(`Unique Images Downloaded: ${totalImagesDownloaded}`);
  console.log(`MediaAsset Records Created: ${totalMediaCreated}`);
  console.log(`Failed Products: ${failedProducts.length}`);
  if (failedProducts.length) console.log(failedProducts);
  console.log(`Failed Images: ${failedImages.length}`);
  if (failedImages.length) console.log(failedImages);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
