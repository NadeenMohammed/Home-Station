import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🚀 Importing authentic Home Station images & products into TiDB...');

  // 1. Update Category Images
  const catImgs: Record<string, string> = {
    'bed-sheet': '/uploads/categories/bed-sheet.jpg',
    'quilt-cover': '/uploads/categories/quilt-cover.jpg',
    'quilt': '/uploads/categories/quilt.jpg',
    'pillows': '/uploads/categories/pillows.jpg',
    'bed-mattresses': '/uploads/categories/bed-mattresses.jpg',
    'fleeces-and-bathrobes': '/uploads/categories/fleeces-and-bathrobes.jpg',
  };
  for (const [slug, url] of Object.entries(catImgs)) {
    await prisma.category.updateMany({ where: { slug }, data: { imageUrl: url } });
  }
  console.log('✅ Updated 6 category images');

  // 2. Update Product Images with Authentic Home Station Photos
  const prodImages: Record<string, string[]> = {
    'royal-egyptian-cotton-sheet-set': ['/uploads/products/beige-cotton-bed-sheet.jpg', '/uploads/products/white-linen-sheet-set.jpg'],
    'elastic-fitted-cotton-sheet-set': ['/uploads/products/white-linen-sheet-set.jpg', '/uploads/products/beige-cotton-bed-sheet.jpg'],
    'hotel-gold-piped-duvet-cover-set': ['/uploads/products/white-hotel-quilt-cover.jpg', '/uploads/products/charcoal-quilt-cover-set.jpg'],
    'navy-hotel-egyptian-quilt-cover-set': ['/uploads/products/charcoal-quilt-cover-set.jpg', '/uploads/products/white-hotel-quilt-cover.jpg'],
    'baffle-box-winter-down-alternative-quilt': ['/uploads/products/baffle-box-white-duvet.jpg', '/uploads/products/folded-white-quilt.jpg'],
    'all-season-summer-breeze-quilt': ['/uploads/products/summer-quilt-navy-room.jpg', '/uploads/products/folded-white-quilt.jpg'],
    'hotel-cloud-memory-foam-pillow-pair': ['/uploads/banners/homestation-hero-collection.jpg', '/uploads/products/white-hotel-quilt-cover.jpg'],
    'diamond-quilted-mattress-topper': ['/uploads/products/supreme-mattress-topper.jpg', '/uploads/products/microfiber-mattress-topper.jpg'],
    'egyptian-cotton-spa-bathrobe-towel-set': ['/uploads/products/hotel-cotton-towels.jpg', '/uploads/banners/homestation-hotel-supply.jpg'],
    'plush-velvet-fleece-throw-blanket': ['/uploads/products/folded-white-quilt.jpg', '/uploads/products/hotel-cotton-towels.jpg'],
  };
  for (const [slug, urls] of Object.entries(prodImages)) {
    const p = await prisma.product.findUnique({ where: { slug } });
    if (!p) continue;
    await prisma.productImage.deleteMany({ where: { productId: p.id } });
    await prisma.productImage.createMany({
      data: urls.map((url, idx) => ({
        productId: p.id,
        url,
        altText: slug,
        sortOrder: idx,
        isFeatured: idx === 0,
      })),
    });
  }
  console.log('✅ Updated product galleries');

  // 3. Upsert Verified Supreme Duvet (550 EGP, was 715 EGP)
  const quiltCat = await prisma.category.findUnique({ where: { slug: 'quilt' } });
  const supremeExists = await prisma.product.findUnique({ where: { slug: 'supreme-duvet-home-station' } });
  if (!supremeExists && quiltCat) {
    const sup = await prisma.product.create({
      data: {
        slug: 'supreme-duvet-home-station',
        sku: 'HS-SD-550',
        categoryId: quiltCat.id,
        regularPrice: 715,
        salePrice: 550,
        status: 'PUBLISHED',
        isFeatured: true,
        isBestSeller: true,
        isNewArrival: true,
        translations: {
          create: [
            {
              locale: 'en',
              name: 'Supreme Duvet | Home Station',
              shortDescription: 'Official Home Station Supreme Duvet with soft quilted box stitching — 30% seasonal offer.',
              fullDescription: 'Experience five-star hotel comfort with the Home Station Supreme Duvet. Featuring crisp white quilted box stitching for even fill distribution and a breathable soft-touch finish.',
            },
            {
              locale: 'ar',
              name: 'لحاف سوبريم | هوم ستيشن',
              shortDescription: 'لحاف سوبريم الرسمي من هوم ستيشن بتصميم مربعات أنيق — خصم 30%.',
              fullDescription: 'استمتع براحة الفنادق الفاخرة مع لحاف سوبريم من هوم ستيشن بتصميم المربعات المبطنة الذي يوزع الحشوة بالتساوي مع ملمس ناعم ومريح.',
            },
          ],
        },
        images: {
          create: [
            { url: '/uploads/products/supreme-duvet-550.jpg', altText: 'Supreme Duvet', sortOrder: 0, isFeatured: true },
            { url: '/uploads/products/baffle-box-white-duvet.jpg', altText: 'Supreme Duvet Detail', sortOrder: 1, isFeatured: false },
          ],
        },
      },
    });
    const v = await prisma.productVariant.create({
      data: {
        productId: sup.id,
        sku: 'HS-SD-550-WH',
        size: 'Standard / King',
        colorNameEn: 'Pure White',
        colorNameAr: 'أبيض ناصع',
        colorHex: '#FFFFFF',
        price: 715,
        salePrice: 550,
        stockQuantity: 25,
        isDefault: true,
      },
    });
    await prisma.inventory.create({
      data: { productId: sup.id, variantId: v.id, quantityOnHand: 25, lowStockThreshold: 5 },
    });
    console.log('✅ Added Supreme Duvet (550 EGP)');
  }

  // 4. Update Banners
  await prisma.banner.updateMany({
    where: { placement: 'HERO' },
    data: { imageUrl: '/uploads/banners/homestation-hero-collection.jpg' },
  });
  await prisma.banner.updateMany({
    where: { placement: 'PROMO_MID' },
    data: { imageUrl: '/uploads/banners/homestation-summer-sale-25.jpg' },
  });

  // 5. Register all authentic images in MediaAsset
  const mediaFiles: Array<[string, string, string]> = [
    ['homestation-hero-collection.jpg', '/uploads/banners/homestation-hero-collection.jpg', 'banners'],
    ['homestation-hotel-supply.jpg', '/uploads/banners/homestation-hotel-supply.jpg', 'banners'],
    ['homestation-summer-sale-25.jpg', '/uploads/banners/homestation-summer-sale-25.jpg', 'banners'],
    ['beige-cotton-bed-sheet.jpg', '/uploads/products/beige-cotton-bed-sheet.jpg', 'products'],
    ['white-linen-sheet-set.jpg', '/uploads/products/white-linen-sheet-set.jpg', 'products'],
    ['white-hotel-quilt-cover.jpg', '/uploads/products/white-hotel-quilt-cover.jpg', 'products'],
    ['charcoal-quilt-cover-set.jpg', '/uploads/products/charcoal-quilt-cover-set.jpg', 'products'],
    ['summer-quilt-navy-room.jpg', '/uploads/products/summer-quilt-navy-room.jpg', 'products'],
    ['supreme-duvet-550.jpg', '/uploads/products/supreme-duvet-550.jpg', 'products'],
    ['baffle-box-white-duvet.jpg', '/uploads/products/baffle-box-white-duvet.jpg', 'products'],
    ['folded-white-quilt.jpg', '/uploads/products/folded-white-quilt.jpg', 'products'],
    ['supreme-mattress-topper.jpg', '/uploads/products/supreme-mattress-topper.jpg', 'products'],
    ['microfiber-mattress-topper.jpg', '/uploads/products/microfiber-mattress-topper.jpg', 'products'],
    ['hotel-cotton-towels.jpg', '/uploads/products/hotel-cotton-towels.jpg', 'products'],
  ];
  for (const [fileName, url, folder] of mediaFiles) {
    const existing = await prisma.mediaAsset.findFirst({ where: { fileName } });
    if (!existing) {
      await prisma.mediaAsset.create({ data: { fileName, url, folder, mimeType: 'image/jpeg' } });
    }
  }
  console.log('✅ Registered all 14 authentic images in Media Library!');
}

main()
  .catch((e) => {
    console.error('❌ Import failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
