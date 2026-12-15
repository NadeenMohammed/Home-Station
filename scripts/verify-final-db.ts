import { PrismaClient } from '@prisma/client';
import fs from 'fs';
import path from 'path';

const prisma = new PrismaClient();

async function main() {
  await prisma.productVariant.update({
    where: { sku: 'HS-VQSS-20122-D1' },
    data: { colorNameEn: 'Dusty Rose', colorNameAr: 'روز هادئ (شكل 1)' },
  });
  await prisma.productVariant.update({
    where: { sku: 'HS-VQSS-20122-D2' },
    data: { colorNameEn: 'Slate Blue', colorNameAr: 'أزرق رمادي (شكل 2)' },
  });

  const products = await prisma.product.findMany({
    include: { images: true, variants: true, translations: true },
  });
  const media = await prisma.mediaAsset.findMany();
  const publicDir = path.join(process.cwd(), 'public');

  let brokenImages = 0;
  let externalImages = 0;
  let totalImages = 0;
  let totalVariantImages = 0;

  for (const p of products) {
    for (const img of p.images) {
      totalImages++;
      if (img.url.startsWith('http')) externalImages++;
      else if (!fs.existsSync(path.join(publicDir, img.url.replace(/^\//, '')))) brokenImages++;
    }
    for (const v of p.variants) {
      if (v.imageUrl) {
        totalVariantImages++;
        if (v.imageUrl.startsWith('http')) externalImages++;
        else if (!fs.existsSync(path.join(publicDir, v.imageUrl.replace(/^\//, '')))) brokenImages++;
      }
    }
  }

  console.log('Total DB products:', products.length);
  console.log('Total MediaAssets:', media.length);
  console.log('Total ProductImage rows:', totalImages);
  console.log('Total ProductVariant.imageUrl rows:', totalVariantImages);
  console.log('Broken local files:', brokenImages);
  console.log('External URLs remaining:', externalImages);

  const p1 = products.find((p) => p.slug === 'velvet-quilt-cotton-sheet-set');
  const p2 = products.find((p) => p.slug === 'turkish-velvet-lace-table-cover-160x250');
  console.log('P1 variants:', p1?.variants.map((v) => `${v.sku} -> ${v.colorNameEn} -> ${v.imageUrl}`));
  console.log('P2 variants:', p2?.variants.map((v) => `${v.sku} -> ${v.colorNameEn} -> ${v.imageUrl}`));
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
