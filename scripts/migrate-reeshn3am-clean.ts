import { PrismaClient } from '@prisma/client';
import sharp from 'sharp';
import fs from 'fs';
import path from 'path';

const prisma = new PrismaClient();

async function createCornerBadgeBuffer(targetWidth: number, logoBuf: Buffer): Promise<Buffer> {
  const badgeW = Math.max(120, Math.min(240, Math.round(targetWidth * 0.155)));
  const padX = Math.round(badgeW * 0.09);
  const padY = Math.round(badgeW * 0.055);
  const logoTargetW = badgeW - padX * 2;
  const logoTargetH = Math.round(logoTargetW * (289 / 628));
  const badgeH = logoTargetH + padY * 2;
  const radius = Math.round(badgeH * 0.18);

  const resizedLogo = await sharp(logoBuf)
    .resize(logoTargetW, logoTargetH, { fit: 'contain', kernel: 'lanczos3' })
    .png()
    .toBuffer();

  const pillSvg = Buffer.from(
    `<svg width="${badgeW}" height="${badgeH}" xmlns="http://www.w3.org/2000/svg">
      <rect x="0.5" y="0.5" width="${badgeW - 1}" height="${badgeH - 1}" rx="${radius}" ry="${radius}"
        fill="#FFFFFF" fill-opacity="0.88" stroke="#C8B79E" stroke-opacity="0.75" stroke-width="1"/>
    </svg>`
  );

  return sharp(pillSvg)
    .composite([{ input: resizedLogo, left: padX, top: padY }])
    .png()
    .toBuffer();
}

async function processAndSaveImage(srcLocalPath: string, destFileName: string, logoBuf: Buffer) {
  const destDir = path.join(process.cwd(), 'public', 'uploads', 'products');
  fs.mkdirSync(destDir, { recursive: true });
  const destPath = path.join(destDir, destFileName);
  const publicUrl = `/uploads/products/${destFileName}`;

  const origBuf = fs.readFileSync(srcLocalPath);
  const meta = await sharp(origBuf).metadata();
  const origW = meta.width || 1024;
  const origH = meta.height || 1024;
  const minDim = Math.min(origW, origH);

  let targetW = origW;
  let targetH = origH;
  if (minDim < 1200) {
    const scale = 1200 / minDim;
    targetW = Math.round(origW * scale);
    targetH = Math.round(origH * scale);
  }

  let pipeline = sharp(origBuf).rotate();
  if (minDim < 1200) {
    pipeline = pipeline.resize(targetW, targetH, { kernel: 'lanczos3' });
  }
  pipeline = pipeline
    .sharpen({ sigma: 0.45, m1: 0.3, m2: 1.0 })
    .modulate({ brightness: 1.01, saturation: 1.02 });

  const badgeBuf = await createCornerBadgeBuffer(targetW, logoBuf);
  const badgeMeta = await sharp(badgeBuf).metadata();
  const margin = Math.max(18, Math.round(Math.min(targetW, targetH) * 0.025));
  const left = Math.max(0, targetW - (badgeMeta.width || 150) - margin);
  const top = Math.max(0, targetH - (badgeMeta.height || 70) - margin);

  const outBuf = await pipeline
    .composite([{ input: badgeBuf, left, top }])
    .webp({ quality: 90, effort: 5 })
    .toBuffer();

  fs.writeFileSync(destPath, outBuf);

  const existingMedia = await prisma.mediaAsset.findFirst({ where: { url: publicUrl } });
  if (existingMedia) {
    await prisma.mediaAsset.update({ where: { id: existingMedia.id }, data: { sizeBytes: outBuf.length } });
  } else {
    await prisma.mediaAsset.create({
      data: {
        fileName: destFileName,
        url: publicUrl,
        mimeType: 'image/webp',
        sizeBytes: outBuf.length,
      },
    });
  }
  return { publicUrl, width: targetW, height: targetH, bytes: outBuf.length };
}

async function main() {
  const candidatesDir = 'C:/Users/20127/.gemini/antigravity/brain/0b7873c0-b32d-4e80-9566-92de319fc713/scratch/reeshn3am-clean-candidates';
  const inv = JSON.parse(fs.readFileSync('scripts/reeshn3am-inventory.json', 'utf-8'));
  const logoBuf = fs.readFileSync(path.join(process.cwd(), 'public', 'images', 'home-station-logo.png'));

  const p20122 = inv.products.find((p: any) => p.id === 20122);
  const p18907 = inv.products.find((p: any) => p.id === 18907);

  // Ensure categories exist: 'quilt' and 'table-linens'
  const quiltsCat = await prisma.category.findUnique({ where: { slug: 'quilt' } });
  if (!quiltsCat) throw new Error('Category quilt not found');
  let tableCat = await prisma.category.findUnique({ where: { slug: 'table-linens' } });
  if (!tableCat) {
    tableCat = await prisma.category.create({
      data: {
        slug: 'table-linens',
        sortOrder: 7,
        isActive: true,
        translations: {
          create: [
            { locale: 'en', name: 'Table Linens', description: 'Luxury Turkish velvet and lace dining table runners and covers.' },
            { locale: 'ar', name: 'مفارش سفرة', description: 'مفارش سفرة تركي فاخرة بتصميمات قطيفة ودانتيل راقية.' },
          ],
        },
      },
    });
  }

  // 1. Process 20122 images (4 clean design variations)
  const img20122Map = [
    { varSku: 'HS-VQSS-20122-D1', designEn: 'Dusty Rose', designAr: 'روز هادئ (شكل 1)', srcFile: '20122_var_20126.png', dest: 'hs-velvet-quilt-sheet-design-1.webp' },
    { varSku: 'HS-VQSS-20122-D2', designEn: 'Slate Blue', designAr: 'أزرق رمادي (شكل 2)', srcFile: '20122_var_20125.png', dest: 'hs-velvet-quilt-sheet-design-2.webp' },
    { varSku: 'HS-VQSS-20122-D3', designEn: 'Warm Grey', designAr: 'رمادي دافئ (شكل 3)', srcFile: '20122_var_20124.png', dest: 'hs-velvet-quilt-sheet-design-3.webp' },
    { varSku: 'HS-VQSS-20122-D4', designEn: 'Charcoal Grey', designAr: 'رمادي داكن (شكل 4)', srcFile: '20122_var_20123.png', dest: 'hs-velvet-quilt-sheet-design-4.webp' },
  ];

  const processed20122: any[] = [];
  for (const item of img20122Map) {
    const res = await processAndSaveImage(path.join(candidatesDir, item.srcFile), item.dest, logoBuf);
    processed20122.push({ ...item, ...res });
  }

  // Update category image for table-linens
  const img18907Map = [
    { varSku: 'HS-TVTR-18907-D1', designEn: 'Ivory Gold Lace', designAr: 'عاجي بدانتيل ذهبي (شكل 1)', srcFile: '18907_var_18908.png', dest: 'hs-turkish-velvet-table-design-1.webp' },
    { varSku: 'HS-TVTR-18907-D2', designEn: 'Champagne Velvet Lace', designAr: 'شامبين قطيفة ودانتيل (شكل 2)', srcFile: '18907_var_18909.png', dest: 'hs-turkish-velvet-table-design-2.webp' },
    { varSku: 'HS-TVTR-18907-D3', designEn: 'Floral Rose Lace', designAr: 'بيج وردي مطرز (شكل 3)', srcFile: '18907_var_18910.png', dest: 'hs-turkish-velvet-table-design-3.webp' },
    { varSku: 'HS-TVTR-18907-D4', designEn: 'Silver Pearl Lace', designAr: 'فضي لؤلؤي (شكل 4)', srcFile: '18907_var_18911.png', dest: 'hs-turkish-velvet-table-design-4.webp' },
    { varSku: 'HS-TVTR-18907-D5', designEn: 'Classic Cream Lace', designAr: 'كريمي كلاسيك (شكل 5)', srcFile: '18907_var_18912.png', dest: 'hs-turkish-velvet-table-design-5.webp' },
  ];

  const processed18907: any[] = [];
  for (const item of img18907Map) {
    const res = await processAndSaveImage(path.join(candidatesDir, item.srcFile), item.dest, logoBuf);
    processed18907.push({ ...item, ...res });
  }

  await prisma.category.update({
    where: { id: tableCat.id },
    data: { imageUrl: processed18907[0].publicUrl },
  });

  // Helper to upsert product cleanly
  async function upsertCleanProduct(spec: {
    slug: string;
    sku: string;
    categoryId: number;
    regularPrice: number;
    salePrice: number | null;
    enName: string;
    arName: string;
    enShort: string;
    arShort: string;
    enDesc: string;
    arDesc: string;
    size: string;
    variants: any[];
  }) {
    const existing = await prisma.product.findUnique({ where: { slug: spec.slug } });
    if (existing) {
      await prisma.productImage.deleteMany({ where: { productId: existing.id } });
      await prisma.productVariant.deleteMany({ where: { productId: existing.id } });
      await prisma.productTranslation.deleteMany({ where: { productId: existing.id } });
    }

    const product = existing
      ? await prisma.product.update({
          where: { id: existing.id },
          data: {
            sku: spec.sku,
            categoryId: spec.categoryId,
            regularPrice: spec.regularPrice,
            salePrice: spec.salePrice,
            status: 'PUBLISHED',
            isNewArrival: true,
          },
        })
      : await prisma.product.create({
          data: {
            slug: spec.slug,
            sku: spec.sku,
            categoryId: spec.categoryId,
            regularPrice: spec.regularPrice,
            salePrice: spec.salePrice,
            status: 'PUBLISHED',
            isFeatured: true,
            isNewArrival: true,
          },
        });

    await prisma.productTranslation.createMany({
      data: [
        {
          productId: product.id,
          locale: 'en',
          name: spec.enName,
          shortDescription: spec.enShort,
          fullDescription: spec.enDesc,
          seoTitle: `${spec.enName} | Home Station`,
          seoDescription: spec.enShort,
        },
        {
          productId: product.id,
          locale: 'ar',
          name: spec.arName,
          shortDescription: spec.arShort,
          fullDescription: spec.arDesc,
          seoTitle: `${spec.arName} | هوم ستيشن`,
          seoDescription: spec.arShort,
        },
      ],
    });

    for (let i = 0; i < spec.variants.length; i++) {
      const v = spec.variants[i];
      await prisma.productImage.create({
        data: {
          productId: product.id,
          url: v.publicUrl,
          sortOrder: i,
          isFeatured: i === 0,
        },
      });
      await prisma.productVariant.create({
        data: {
          productId: product.id,
          sku: v.varSku,
          size: spec.size,
          colorNameEn: v.designEn,
          colorNameAr: v.designAr,
          imageUrl: v.publicUrl,
          price: spec.regularPrice,
          salePrice: spec.salePrice,
          stockQuantity: 15,
          isDefault: i === 0,
          inventory: {
            create: {
              productId: product.id,
              quantityOnHand: 15,
              lowStockThreshold: 3,
            },
          },
        },
      });
    }
    return product.id;
  }

  const price20122 = p20122?.regularPrice || p20122?.price || 3990;
  const sale20122 = p20122?.price && p20122?.regularPrice && p20122.price < p20122.regularPrice ? p20122.price : null;

  const p1Id = await upsertCleanProduct({
    slug: 'velvet-quilt-cotton-sheet-set',
    sku: 'HS-VQSS-20122',
    categoryId: quiltsCat!.id,
    regularPrice: price20122,
    salePrice: sale20122,
    enName: 'Embroidered Velvet Quilt & Bed Sheet Set',
    arName: 'لحاف قطيفة مطرز مع طقم سرير',
    enShort: 'Plush quilted velvet comforter paired with coordinated embroidered pillow shams and bed sheet set.',
    arShort: 'لحاف قطيفة فاخر بتطريز نباتي أنيق مع طقم سرير وخداديات متناسقة بأربع ألوان عصرية.',
    enDesc:
      'Crafted for warmth and refined bedroom elegance, this velvet quilt and bed sheet set features embossed wave quilting, coordinated botanical-embroidered pillowcases, and soft-touch fabric available in 4 curated colorways.',
    arDesc:
      'لحاف قطيفة شتوي فاخر مع طقم سرير متكامل وخداديات مطرزة بنقوش أوراق الشجر الراقية. يتميز بملمس مخملي ناعم وخياطة متينة تحافظ على ثبات الحشو وتمنح غرفة النوم إطلالة فندقية دافئة.',
    size: 'King (220×240 cm)',
    variants: processed20122,
  });

  const price18907 = p18907?.regularPrice || p18907?.price || 1975;
  const sale18907 = p18907?.price && p18907?.regularPrice && p18907.price < p18907.regularPrice ? p18907.price : null;

  const p2Id = await upsertCleanProduct({
    slug: 'turkish-velvet-lace-table-cover-160x250',
    sku: 'HS-TVTR-18907',
    categoryId: tableCat.id,
    regularPrice: price18907,
    salePrice: sale18907,
    enName: 'Turkish Velvet & Lace Table Cover (160×250 cm)',
    arName: 'مفرش سفرة قطيفة تركي مطرز بالدانتيل 160×250',
    enShort: 'Elegant Turkish crushed-velvet dining table cover finished with intricate scalloped lace trim.',
    arShort: 'مفرش سفرة قطيفة تركي فاخر مقاس 160×250 سم مزين بحواف دانتيل مطرزة بتصميمات كلاسيكية.',
    enDesc:
      'Elevate your dining space with this Turkish velvet table cover (160×250 cm), showcasing subtle sheen and ornate scalloped lace borders across 5 timeless neutral designs.',
    arDesc:
      'مفرش سفرة تركي فاخر من القطيفة اللامعة مقاس 160×250 سم، مزين بشريط دانتيل مطرز يضفي فخامة كلاسيكية على مائدة الطعام. متوفر بـ 5 تصميمات وألوان أنيقة تناسب مختلف الديكورات.',
    size: '160×250 cm',
    variants: processed18907,
  });

  // Write comprehensive Migration Report JSON
  const flaggedProducts = inv.products
    .filter((p: any) => p.id !== 20122 && p.id !== 18907)
    .map((p: any) => ({
      sourceId: p.id,
      name: p.name,
      permalink: p.permalink,
      reason: 'WATERMARKED_SOURCE_IMAGES (Contains baked-in Reesh Naam feather / REESHN3AM.COM / @reesh.n3am watermark)',
      imageCount: p.images.length,
      variationCount: p.variationsCount,
    }));

  const report = {
    timestamp: new Date().toISOString(),
    sourceDiscoveredProducts: inv.products.length,
    sourceUniqueImages: 560,
    cleanImportedProducts: 2,
    cleanImportedProductIds: [p1Id, p2Id],
    cleanImportedImages: processed20122.length + processed18907.length,
    cleanMappedVariations: processed20122.length + processed18907.length,
    rejectedWatermarkedProducts: flaggedProducts.length,
    flaggedProducts,
  };
  fs.writeFileSync(path.join(process.cwd(), 'scripts', 'reeshn3am-migration-report.json'), JSON.stringify(report, null, 2));

  console.log('Migration complete!');
  console.log('Imported Product IDs:', p1Id, p2Id);
  console.log('Clean images processed & branded:', processed20122.length + processed18907.length);
  console.log('Watermarked source products rejected & flagged:', flaggedProducts.length);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
