import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🧹 Clearing old products from dashboard...');

  // Clear dependent tables safely so products can be replaced cleanly
  await prisma.cartItem.deleteMany({});
  await prisma.wishlistItem.deleteMany({});
  await prisma.orderItem.deleteMany({});
  await prisma.order.deleteMany({});
  await prisma.review.deleteMany({});
  await prisma.inventoryMovement.deleteMany({});
  await prisma.inventory.deleteMany({});
  await prisma.productVariant.deleteMany({});
  await prisma.productImage.deleteMany({});
  await prisma.productTranslation.deleteMany({});
  await prisma.product.deleteMany({});

  console.log('✅ Old products cleared.');

  const cats = await prisma.category.findMany();
  const catBySlug = new Map(cats.map((c) => [c.slug, c.id]));

  // Update category thumbnails to match the new 8-product collection
  const catThumbnails: Record<string, string> = {
    'bed-sheet': '/uploads/products/aurelia-percale-sheet-set.webp',
    'quilt-cover': '/uploads/products/solis-piped-quilt-cover-set.webp',
    'quilt': '/uploads/products/meridian-diamond-cotton-quilt.webp',
    'pillows': '/uploads/products/cloudcore-ergonomic-pillow.webp',
    'bed-mattresses': '/uploads/products/sovereign-hybrid-mattress.webp',
    'fleeces-and-bathrobes': '/uploads/products/haven-fleece-bathrobe-bundle.webp',
  };
  for (const [slug, url] of Object.entries(catThumbnails)) {
    await prisma.category.updateMany({ where: { slug }, data: { imageUrl: url } });
  }

  const catalog = [
    {
      slug: 'aurelia-organic-percale-sheet-set',
      sku: 'BS-AUR-001',
      categorySlug: 'bed-sheet',
      subcategorySlug: 'cotton-sheets',
      price: 7100,
      isFeatured: true,
      isBestSeller: true,
      isNewArrival: true,
      image: '/uploads/products/aurelia-percale-sheet-set.webp',
      gallery: '/uploads/products/solis-piped-quilt-cover-set.webp',
      nameEn: 'Aurelia Organic Percale Sheet Set',
      nameAr: 'طقم ملاية أوريليا قطن عضوي بيركال',
      descEn:
        'Crisp 400-thread-count GOTS-certified long-staple organic cotton percale sheet set with a cool matte finish and 16-inch deep-pocket fitted sheet. Includes flat sheet, fitted sheet, and two envelope pillowcases.',
      descAr:
        'طقم ملاية من القطن العضوي طويل التيلة المعتمد (400 فتلة) بنسيج بيركال بارد ومطفي مع ملاية بأستيك عميقة 16 بوصة. يشمل ملاية مسطحة، ملاية بأستيك، و2 كيس مخدة.',
      specsEn: { Material: '100% GOTS Organic Cotton Percale', ThreadCount: '400 TC', Colors: 'Golden Amber, Warm Cream, Midnight Navy', Sizes: 'Twin to Cal King', Included: 'Flat Sheet, Fitted Sheet, 2 Envelope Pillowcases' },
      specsAr: { 'الخامة': 'قطن عضوي طويل التيلة 100%', 'عدد الفتلات': '400 فتلة بيركال', 'الألوان': 'عنبر ذهبي، كريمي دافئ، كحلي ليلي', 'المقاسات': 'توين إلى كال كينج', 'المحتويات': 'ملاية مسطحة + ملاية بأستيك + 2 كيس مخدة' },
      variants: [
        { sku: 'BS-AUR-001-KG-GA', size: 'King', colorNameEn: 'Golden Amber', colorNameAr: 'عنبر ذهبي', colorHex: '#D99B26', stock: 16, isDefault: true },
        { sku: 'BS-AUR-001-QN-WC', size: 'Queen', colorNameEn: 'Warm Cream', colorNameAr: 'كريمي دافئ', colorHex: '#F8F5EF', stock: 14, isDefault: false },
        { sku: 'BS-AUR-001-TW-NV', size: 'Twin', colorNameEn: 'Midnight Navy', colorNameAr: 'كحلي ليلي', colorHex: '#0D1B4C', stock: 10, isDefault: false },
      ],
    },
    {
      slug: 'solis-piped-linen-quilt-cover-set',
      sku: 'QC-SOL-002',
      categorySlug: 'quilt-cover',
      subcategorySlug: 'premium-duvet-covers',
      price: 9250,
      isFeatured: true,
      isBestSeller: true,
      isNewArrival: true,
      image: '/uploads/products/solis-piped-quilt-cover-set.webp',
      gallery: '/uploads/products/aurelia-percale-sheet-set.webp',
      nameEn: 'Solis Piped Linen Quilt Cover Set',
      nameAr: 'طقم غطاء لحاف سوليس كتان بحواف كحلي',
      descEn:
        'Pre-washed 175 GSM European flax linen quilt cover in warm cream framed with tailored midnight navy border piping, hidden button closures, and eight interior corner ties. Includes two piped shams.',
      descAr:
        'غطاء لحاف من الكتان الأوروبي المغسول مسبقاً (175 جم) باللون الكريمي الدافئ مع حواف كحلي أنيقة، أزرار مخفية، و8 أربطة تثبيت داخلية. يشمل 2 كيس خددية.',
      specsEn: { Material: '175 GSM European Flax Linen', Color: 'Cream / Navy Piping', Sizes: 'Full/Queen, King/Cal King', Included: '1 Quilt Cover + 2 Piped Shams' },
      specsAr: { 'الخامة': 'كتان أوروبي 175 جم', 'اللون': 'كريمي بحواف كحلي', 'المقاسات': 'كوين / كينج', 'المحتويات': 'غطاء لحاف + 2 كيس خددية' },
      variants: [
        { sku: 'QC-SOL-002-KG-CR', size: 'King / Cal King', colorNameEn: 'Cream / Navy Piping', colorNameAr: 'كريمي / حواف كحلي', colorHex: '#F8F5EF', stock: 12, isDefault: true },
        { sku: 'QC-SOL-002-QN-CR', size: 'Full / Queen', colorNameEn: 'Cream / Navy Piping', colorNameAr: 'كريمي / حواف كحلي', colorHex: '#F8F5EF', stock: 10, isDefault: false },
      ],
    },
    {
      slug: 'meridian-diamond-stitched-cotton-quilt',
      sku: 'QT-MER-003',
      categorySlug: 'quilt',
      subcategorySlug: 'winter-quilts',
      price: 10300,
      isFeatured: true,
      isBestSeller: true,
      isNewArrival: false,
      image: '/uploads/products/meridian-diamond-cotton-quilt.webp',
      gallery: '/uploads/products/heirloom-patchwork-artisan-quilt.webp',
      nameEn: 'Meridian Diamond-Stitched Cotton Quilt',
      nameAr: 'لحاف ميريديان قطن مبطن بنقشة ماسية',
      descEn:
        'All-season heavyweight geometric diamond-quilted bedspread crafted with a stone-washed cotton voile shell in deep midnight navy and 220 GSM recycled down-alternative fill for balanced year-round warmth.',
      descAr:
        'مفرش لحاف هندسي مبطن لجميع الفصول مصنوع من قماش القطن الفوال المغسول بالحجر باللون الكحلي العميق وحشوة بديل ريش 220 جم لدفء متوازن طوال العام.',
      specsEn: { Shell: 'Stone-Washed Cotton Voile', Fill: '220 GSM Recycled Down-Alternative', Colors: 'Midnight Navy, Golden Amber, Oatmeal', Sizes: 'Twin/XL to King' },
      specsAr: { 'الغلاف': 'قطن فوال مغسول', 'الحشوة': '220 جم بديل ريش', 'الألوان': 'كحلي ليلي، عنبر ذهبي، شوفان', 'المقاسات': 'توين إلى كينج' },
      variants: [
        { sku: 'QT-MER-003-KG-NV', size: 'King', colorNameEn: 'Midnight Navy', colorNameAr: 'كحلي ليلي', colorHex: '#0D1B4C', stock: 14, isDefault: true },
        { sku: 'QT-MER-003-QN-GA', size: 'Queen', colorNameEn: 'Golden Amber', colorNameAr: 'عنبر ذهبي', colorHex: '#D99B26', stock: 8, isDefault: false },
      ],
    },
    {
      slug: 'heirloom-patchwork-artisan-quilt',
      sku: 'QT-HEI-004',
      categorySlug: 'quilt',
      subcategorySlug: 'supreme-quilts',
      price: 12000,
      isFeatured: true,
      isBestSeller: false,
      isNewArrival: true,
      image: '/uploads/products/heirloom-patchwork-artisan-quilt.webp',
      gallery: '/uploads/products/meridian-diamond-cotton-quilt.webp',
      nameEn: 'Heirloom Patchwork Artisan Quilt',
      nameAr: 'لحاف هيرلوم باتشورك يدوي فاخر',
      descEn:
        'Hand-pieced geometric patchwork quilt combining yarn-dyed solids, pinstripes, and delicate botanical prints in midnight navy, golden amber, and cream with 100% natural cotton batting and swirl quilting.',
      descAr:
        'لحاف باتشورك هندسي مجمع يدوياً يجمع بين الألوان السادة والخطوط والنقشات النباتية بالكحلي والعنبر الذهبي والكريمي مع حشوة قطن طبيعي 100%.',
      specsEn: { Batting: '100% Natural Cotton', Colors: 'Navy, Amber & Cream Multi', Sizes: 'Throw, Full/Queen, King', Craft: 'Hand-pieced Swirl Quilting' },
      specsAr: { 'الحشوة': 'قطن طبيعي 100%', 'الألوان': 'كحلي وعنبر وكريمي', 'المقاسات': 'ثرو، كوين، كينج' },
      variants: [
        { sku: 'QT-HEI-004-KG-ML', size: 'King', colorNameEn: 'Navy, Amber & Cream', colorNameAr: 'كحلي وعنبر وكريمي', colorHex: '#0D1B4C', stock: 9, isDefault: true },
        { sku: 'QT-HEI-004-QN-ML', size: 'Full / Queen', colorNameEn: 'Navy, Amber & Cream', colorNameAr: 'كحلي وعنبر وكريمي', colorHex: '#0D1B4C', stock: 11, isDefault: false },
      ],
    },
    {
      slug: 'cloudcore-dual-chamber-ergonomic-pillow',
      sku: 'PL-CLD-005',
      categorySlug: 'pillows',
      subcategorySlug: 'memory-foam-pillows',
      price: 4150,
      isFeatured: true,
      isBestSeller: true,
      isNewArrival: false,
      image: '/uploads/products/cloudcore-ergonomic-pillow.webp',
      gallery: '/uploads/products/vespera-accent-cushion-duo.webp',
      nameEn: 'CloudCore Dual-Chamber Ergonomic Pillow',
      nameAr: 'مخدة كلاود كور طبية مزدوجة الحجرة',
      descEn:
        'Medium-plush sleeping pillow pairing an inner supportive memory-fiber core with an outer silky gel-microfiber chamber. Encased in a 350-thread-count cotton sateen gusseted shell with adjustable loft zipper.',
      descAr:
        'مخدة نوم متوسطة النعومة تجمع بين قلب داعم من الميموري فايبر وغلاف خارجي حريري من الجل مايكروفايبر، داخل قماش قطن ساتان 350 فتلة بسوستة لضبط الارتفاع.',
      specsEn: { Shell: '350 TC Cotton Sateen', Core: 'Supportive Memory-Fiber + Gel-Microfiber', Colors: 'Warm Cream, Crisp White', Sizes: 'Standard/Queen, King' },
      specsAr: { 'الغلاف': 'قطن ساتان 350 فتلة', 'الحشوة': 'ميموري فايبر + جل مايكروفايبر', 'الألوان': 'كريمي دافئ، أبيض ناصع', 'المقاسات': 'ستاندرد/كوين، كينج' },
      variants: [
        { sku: 'PL-CLD-005-STD-WC', size: 'Standard / Queen', colorNameEn: 'Warm Cream', colorNameAr: 'كريمي دافئ', colorHex: '#F8F5EF', stock: 22, isDefault: true },
        { sku: 'PL-CLD-005-KG-WH', size: 'King', colorNameEn: 'Crisp White', colorNameAr: 'أبيض ناصع', colorHex: '#FFFFFF', stock: 15, isDefault: false },
      ],
    },
    {
      slug: 'vespera-linen-boucle-accent-cushion-duo',
      sku: 'PL-VES-006',
      categorySlug: 'pillows',
      subcategorySlug: 'decorative-pillows',
      price: 3800,
      isFeatured: true,
      isBestSeller: false,
      isNewArrival: true,
      image: '/uploads/products/vespera-accent-cushion-duo.webp',
      gallery: '/uploads/products/cloudcore-ergonomic-pillow.webp',
      nameEn: 'Vespera Linen & Bouclé Accent Cushion Duo',
      nameAr: 'طقم خدديات ديكور فيسبيرا كتان وبوكليه (قطعتين)',
      descEn:
        'Coordinated two-piece decorative cushion set pairing a 20" square washed midnight navy Belgian flax linen pillow with a 14"×22" golden amber textured bouclé lumbar cushion and feather-down inserts.',
      descAr:
        'طقم خدديات ديكور متناسق من قطعتين يجمع بين خددية مربعة 20 بوصة من الكتان البلجيكي الكحلي وخددية مستطيلة 14×22 بوصة من البوكليه العنبر الذهبي مع الحشوة الداخلية.',
      specsEn: { Materials: 'Belgian Flax Linen & Textured Bouclé', Insert: 'Feather-Down Inserts Included', Colors: 'Midnight Navy & Golden Amber', Set: '2 Covers + 2 Inserts' },
      specsAr: { 'الخامة': 'كتان بلجيكي وبوكليه', 'الحشوة': 'ريش طبيعي مشمول', 'الألوان': 'كحلي ليلي وعنبر ذهبي', 'المحتويات': '2 غلاف + 2 حشوة' },
      variants: [
        { sku: 'PL-VES-006-DUO', size: '20"x20" + 14"x22"', colorNameEn: 'Midnight Navy & Golden Amber', colorNameAr: 'كحلي وعنبر ذهبي', colorHex: '#0D1B4C', stock: 18, isDefault: true },
      ],
    },
    {
      slug: 'sovereign-hybrid-euro-top-mattress',
      sku: 'MT-SOV-007',
      categorySlug: 'bed-mattresses',
      subcategorySlug: 'mattress-toppers',
      price: 63200,
      isFeatured: true,
      isBestSeller: true,
      isNewArrival: false,
      image: '/uploads/products/sovereign-hybrid-mattress.webp',
      gallery: '/uploads/products/solis-piped-quilt-cover-set.webp',
      nameEn: 'Sovereign Hybrid Euro-Top Mattress (13-Inch)',
      nameAr: 'مرتبة سوفرين هايبرد يورو توب (13 بوصة)',
      descEn:
        'Luxury 13-inch medium-firm hybrid mattress featuring a hand-tufted organic cotton and wool Euro-top with navy piped edges, cooling gel memory foam, and 5-zone individually wrapped pocketed coils.',
      descAr:
        'مرتبة هايبرد فاخرة بارتفاع 13 بوصة وصلابة متوسطة، مزودة بطبقة يورو توب من القطن العضوي والصوف بحواف كحلي، وميموري فوم جل بارد، وسوست منفصلة 5 مناطق.',
      specsEn: { Profile: '13" Medium-Firm Hybrid', TopLayer: 'Hand-Tufted Organic Cotton & Wool', Support: 'Cooling Gel Memory Foam + 5-Zone Pocketed Coils', Sizes: 'Twin, Full, Queen, King, Cal King' },
      specsAr: { 'الارتفاع': '13 بوصة (صلابة متوسطة)', 'الطبقة العلوية': 'قطن عضوي وصوف', 'الدعم': 'ميموري فوم بارد + سوست منفصلة 5 مناطق', 'المقاسات': 'توين، كوين، كينج' },
      variants: [
        { sku: 'MT-SOV-007-KG', size: 'King', colorNameEn: 'Cream / Navy Edge', colorNameAr: 'كريمي / حواف كحلي', colorHex: '#F8F5EF', stock: 6, isDefault: true },
        { sku: 'MT-SOV-007-QN', size: 'Queen', colorNameEn: 'Cream / Navy Edge', colorNameAr: 'كريمي / حواف كحلي', colorHex: '#F8F5EF', stock: 8, isDefault: false },
      ],
    },
    {
      slug: 'haven-plush-fleece-bathrobe-throw-bundle',
      sku: 'FB-HAV-008',
      categorySlug: 'fleeces-and-bathrobes',
      subcategorySlug: 'bathrobes',
      price: 6600,
      isFeatured: true,
      isBestSeller: true,
      isNewArrival: true,
      image: '/uploads/products/haven-fleece-bathrobe-bundle.webp',
      gallery: '/uploads/products/aurelia-percale-sheet-set.webp',
      nameEn: 'Haven Plush Fleece Bathrobe & Throw Bundle',
      nameAr: 'طقم روب حمام فليس هيفن وبطانية ثرو',
      descEn:
        'Ultra-soft 340 GSM anti-pill coral fleece shawl-collar bathrobe with deep patch pockets and turn-back cuffs, paired with a matching 60"×80" brushed fleece throw blanket for spa-level loungewear comfort.',
      descAr:
        'روب حمام فائق النعومة من الفليس 340 جم بياقة شال وجيوب عميقة، مرفق ببطانية ثرو متطابقة مقاس 60×80 بوصة لراحة منزلية بمستوى السبا.',
      specsEn: { Material: '340 GSM Anti-Pill Coral Fleece', ThrowSize: '60" × 80"', Colors: 'Midnight Navy, Golden Amber, Cream', Sizes: 'S/M, L/XL' },
      specsAr: { 'الخامة': 'فليس 340 جم مقاوم للوبر', 'مقاس البطانية': '60 × 80 بوصة', 'الألوان': 'كحلي ليلي، عنبر ذهبي، كريمي', 'المقاسات': 'S/M, L/XL' },
      variants: [
        { sku: 'FB-HAV-008-LXL-NV', size: 'L / XL', colorNameEn: 'Midnight Navy', colorNameAr: 'كحلي ليلي', colorHex: '#0D1B4C', stock: 12, isDefault: true },
        { sku: 'FB-HAV-008-SM-GA', size: 'S / M', colorNameEn: 'Golden Amber', colorNameAr: 'عنبر ذهبي', colorHex: '#D99B26', stock: 10, isDefault: false },
      ],
    },
  ];

  for (const item of catalog) {
    const catId = catBySlug.get(item.categorySlug) || cats[0].id;
    const subId = catBySlug.get(item.subcategorySlug) || null;

    const created = await prisma.product.create({
      data: {
        slug: item.slug,
        sku: item.sku,
        categoryId: catId,
        subcategoryId: subId,
        regularPrice: item.price,
        salePrice: null,
        status: 'PUBLISHED',
        isFeatured: item.isFeatured,
        isBestSeller: item.isBestSeller,
        isNewArrival: item.isNewArrival,
        ratingAvg: 5.0,
        reviewCount: 0,
        popularityScore: 90,
        lowStockThreshold: 5,
        translations: {
          create: [
            {
              locale: 'en',
              name: item.nameEn,
              shortDescription: item.descEn,
              fullDescription: item.descEn,
              specifications: JSON.stringify(item.specsEn),
              seoTitle: `${item.nameEn} | Home Station`,
              seoDescription: item.descEn,
            },
            {
              locale: 'ar',
              name: item.nameAr,
              shortDescription: item.descAr,
              fullDescription: item.descAr,
              specifications: JSON.stringify(item.specsAr),
              seoTitle: `${item.nameAr} | هوم ستيشن`,
              seoDescription: item.descAr,
            },
          ],
        },
        images: {
          create: [
            { url: item.image, altText: item.nameEn, sortOrder: 0, isFeatured: true },
            { url: item.gallery, altText: `${item.nameEn} Gallery`, sortOrder: 1, isFeatured: false },
          ],
        },
      },
    });

    for (const v of item.variants) {
      const variant = await prisma.productVariant.create({
        data: {
          productId: created.id,
          sku: v.sku,
          size: v.size,
          colorNameEn: v.colorNameEn,
          colorNameAr: v.colorNameAr,
          colorHex: v.colorHex,
          price: item.price,
          salePrice: null,
          stockQuantity: v.stock,
          isDefault: v.isDefault,
        },
      });
      await prisma.inventory.create({
        data: {
          productId: created.id,
          variantId: variant.id,
          quantityOnHand: v.stock,
          lowStockThreshold: 5,
        },
      });
    }

    // Register in MediaAsset if not present
    const fileName = item.image.split('/').pop() || `${item.sku}.webp`;
    const existsMedia = await prisma.mediaAsset.findFirst({ where: { fileName } });
    if (!existsMedia) {
      await prisma.mediaAsset.create({
        data: { fileName, url: item.image, folder: 'products', mimeType: 'image/webp' },
      });
    }
  }

  console.log('✅ Replaced catalog with all 8 PDF products & WebP images!');
}

main()
  .catch((e) => {
    console.error('❌ Replacement failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
