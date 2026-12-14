import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding Home Station database (Demo & Initial Catalog Data)...');

  // 1. Roles & Permissions
  const roleDefinitions = [
    { name: 'SUPER_ADMIN', description: 'Full unrestricted access to all store & system settings' },
    { name: 'ADMIN', description: 'Store administrator with full catalog, order, and CMS access' },
    { name: 'INVENTORY_MANAGER', description: 'Manages products, variants, and stock movements' },
    { name: 'ORDER_MANAGER', description: 'Manages orders, statuses, shipping, and customers' },
    { name: 'CUSTOMER', description: 'Registered storefront customer' },
  ];

  const roles: Record<string, number> = {};
  for (const r of roleDefinitions) {
    const role = await prisma.role.upsert({
      where: { name: r.name },
      update: { description: r.description },
      create: r,
    });
    roles[r.name] = role.id;
  }

  const permissionKeys = [
    'dashboard:view',
    'products:read',
    'products:write',
    'categories:write',
    'inventory:read',
    'inventory:write',
    'orders:read',
    'orders:write',
    'customers:read',
    'coupons:write',
    'cms:write',
    'reviews:write',
    'settings:write',
  ];

  const permMap: Record<string, number> = {};
  for (const key of permissionKeys) {
    const p = await prisma.permission.upsert({
      where: { key },
      update: {},
      create: { key, description: `Permission for ${key}` },
    });
    permMap[key] = p.id;
  }

  const rolePerms: Record<string, string[]> = {
    SUPER_ADMIN: permissionKeys,
    ADMIN: permissionKeys.filter((k) => k !== 'settings:write').concat(['settings:write']),
    INVENTORY_MANAGER: ['dashboard:view', 'products:read', 'products:write', 'inventory:read', 'inventory:write'],
    ORDER_MANAGER: ['dashboard:view', 'orders:read', 'orders:write', 'customers:read'],
    CUSTOMER: [],
  };

  for (const [roleName, keys] of Object.entries(rolePerms)) {
    for (const k of keys) {
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: roles[roleName], permissionId: permMap[k] } },
        update: {},
        create: { roleId: roles[roleName], permissionId: permMap[k] },
      });
    }
  }

  // 2. Admin & Demo Customer Users
  const adminEmail = process.env.ADMIN_EMAIL || 'homestation158@gmail.com';
  const adminPassword = process.env.ADMIN_PASSWORD || 'ChangeMe!HomeStation2026';
  const adminName = process.env.ADMIN_NAME || 'Home Station Admin';

  const adminUser = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      email: adminEmail,
      passwordHash: await bcrypt.hash(adminPassword, 12),
      name: adminName,
      phone: '01098336319',
      roleId: roles.SUPER_ADMIN,
      preferredLang: 'en',
    },
  });

  const customerHash = await bcrypt.hash('Customer@2026', 12);
  const demoCustomers = [
    { email: 'nadia.hassan@example.com', name: 'Nadia Hassan', phone: '01012345678', preferredLang: 'ar' },
    { email: 'omar.tarek@example.com', name: 'Omar Tarek', phone: '01198765432', preferredLang: 'en' },
    { email: 'salma.mahmoud@example.com', name: 'Salma Mahmoud', phone: '01234567890', preferredLang: 'ar' },
  ];

  const createdCustomers = [];
  for (const c of demoCustomers) {
    const u = await prisma.user.upsert({
      where: { email: c.email },
      update: {},
      create: {
        ...c,
        passwordHash: customerHash,
        roleId: roles.CUSTOMER,
      },
    });
    createdCustomers.push(u);
  }

  // 3. Categories & Subcategories (Aligned with comfybedeg.com structure)
  const categoryTree = [
    {
      slug: 'bed-sheet',
      imageUrl: '/images/products/bedsheet-set.jpg',
      sortOrder: 1,
      en: { name: 'Bed Sheet', description: '100% Egyptian cotton bed sheets crafted for breathable everyday luxury.' },
      ar: { name: 'ملايات السرير', description: 'ملايات قطن مصري 100% مصممة لنعومة فائقة وتهوية مثالية.' },
      children: [
        { slug: 'regular-sheet-sets', en: 'Regular Sheet Sets', ar: 'أطقم ملايات عادية' },
        { slug: 'elastic-sheet-sets', en: 'Elastic Sheet Sets', ar: 'أطقم ملايات بأستيك' },
        { slug: 'cotton-sheets', en: 'Cotton Sheets', ar: 'ملايات قطن صافي' },
        { slug: 'luxury-sheet-sets', en: 'Luxury Sheet Sets', ar: 'أطقم ملايات فاخرة' },
      ],
    },
    {
      slug: 'quilt-cover',
      imageUrl: '/images/products/duvet-set.jpg',
      sortOrder: 2,
      en: { name: 'Quilt Cover', description: 'Hotel-inspired quilt & duvet covers with tailored piping and hidden closures.' },
      ar: { name: 'أغطية اللحاف', description: 'أغطية لحاف فندقية بتفاصيل أنيقة وإغلاق مخفي.' },
      children: [
        { slug: 'standard-duvet-covers', en: 'Standard Quilt Covers', ar: 'أغطية لحاف قياسية' },
        { slug: 'premium-duvet-covers', en: 'Premium Quilt Covers', ar: 'أغطية لحاف بريميوم' },
        { slug: 'decorative-duvet-covers', en: 'Decorative Quilt Covers', ar: 'أغطية لحاف مزخرفة' },
      ],
    },
    {
      slug: 'quilt',
      imageUrl: '/images/products/winter-comforter.jpg',
      sortOrder: 3,
      en: { name: 'Quilt', description: 'All-season, winter, summer, and supreme quilts engineered for cloud-like warmth.' },
      ar: { name: 'الألحفة', description: 'ألحفة شتوية وصيفية وسوبريم ومايكروفايبر مصممة لدفء مريح.' },
      children: [
        { slug: 'winter-quilts', en: 'Winter Quilts', ar: 'ألحفة شتوية' },
        { slug: 'summer-quilts', en: 'Summer Quilts', ar: 'ألحفة صيفية' },
        { slug: 'microfiber-quilts', en: 'Microfiber Quilts', ar: 'ألحفة مايكروفايبر' },
        { slug: 'supreme-quilts', en: 'Supreme Quilts', ar: 'ألحفة سوبريم' },
      ],
    },
    {
      slug: 'pillows',
      imageUrl: '/images/products/pillows-topper.jpg',
      sortOrder: 4,
      en: { name: 'Pillows', description: 'Ergonomic memory foam, cloud, hollow fiber, and hotel down-alternative pillows.' },
      ar: { name: 'المخدات والوسائد', description: 'مخدات سحابية وميموري فوم وفايبر فندقية لراحة الرقبة والظهر.' },
      children: [
        { slug: 'fiber-pillows', en: 'Fiber Pillows', ar: 'مخدات فايبر' },
        { slug: 'hollow-pillows', en: 'Hollow Pillows', ar: 'مخدات هولو فايبر' },
        { slug: 'memory-foam-pillows', en: 'Memory Foam Pillows', ar: 'مخدات ميموري فوم' },
        { slug: 'microfiber-pillows', en: 'Microfiber Pillows', ar: 'مخدات مايكروفايبر' },
        { slug: 'decorative-pillows', en: 'Decorative Pillows', ar: 'خدديات ديكور' },
      ],
    },
    {
      slug: 'bed-mattresses',
      imageUrl: '/images/products/pillows-topper.jpg',
      sortOrder: 5,
      en: { name: 'Bed Mattresses', description: 'Microfiber mattress toppers, waterproof protectors, and sleep support accessories.' },
      ar: { name: 'المراتب ومراتب التطرية', description: 'مراتب تطرية مايكروفايبر وواقيات مراتب وإكسسوارات النوم.' },
      children: [
        { slug: 'mattress-protectors', en: 'Mattress Protectors', ar: 'واقي مراتب' },
        { slug: 'mattress-toppers', en: 'Mattress Toppers', ar: 'توبر مراتب' },
        { slug: 'memory-foam-toppers', en: 'Memory Foam Toppers', ar: 'توبر ميموري فوم' },
        { slug: 'mattress-accessories', en: 'Mattress Accessories', ar: 'إكسسوارات المراتب' },
      ],
    },
    {
      slug: 'fleeces-and-bathrobes',
      imageUrl: '/images/products/towels-bathrobe.jpg',
      sortOrder: 6,
      en: { name: 'Fleeces and Bathrobes', description: 'Plush Egyptian cotton towels, waffle bathrobes, and cozy fleeces.' },
      ar: { name: 'البطاطين وأرواب الحمام', description: 'فوط قطن مصري وأرواب حمام فاخرة وبطاطين ناعمة.' },
      children: [
        { slug: 'bathrobes', en: 'Bathrobes', ar: 'أرواب حمام' },
        { slug: 'bath-towels', en: 'Bath Towels', ar: 'فوط استحمام' },
        { slug: 'face-towels', en: 'Face Towels', ar: 'فوط وجه' },
        { slug: 'hand-towels', en: 'Hand Towels', ar: 'فوط يد' },
        { slug: 'towel-sets', en: 'Towel Sets', ar: 'أطقم فوط' },
        { slug: 'blankets', en: 'Fleeces & Blankets', ar: 'بطاطين' },
      ],
    },
  ];

  const catIds: Record<string, number> = {};
  for (const cat of categoryTree) {
    const parent = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { imageUrl: cat.imageUrl, sortOrder: cat.sortOrder },
      create: {
        slug: cat.slug,
        imageUrl: cat.imageUrl,
        sortOrder: cat.sortOrder,
        isActive: true,
        translations: {
          create: [
            { locale: 'en', name: cat.en.name, description: cat.en.description },
            { locale: 'ar', name: cat.ar.name, description: cat.ar.description },
          ],
        },
      },
    });
    catIds[cat.slug] = parent.id;

    let subOrder = 1;
    for (const sub of cat.children) {
      const child = await prisma.category.upsert({
        where: { slug: sub.slug },
        update: { parentId: parent.id, sortOrder: subOrder },
        create: {
          slug: sub.slug,
          parentId: parent.id,
          sortOrder: subOrder,
          isActive: true,
          translations: {
            create: [
              { locale: 'en', name: sub.en },
              { locale: 'ar', name: sub.ar },
            ],
          },
        },
      });
      catIds[sub.slug] = child.id;
      subOrder += 1;
    }
  }

  // 4. Demo Products (with variants & inventory)
  const demoProducts = [
    {
      slug: 'royal-egyptian-cotton-sheet-set',
      sku: 'HS-BS-1001',
      categorySlug: 'bed-sheet',
      subcategorySlug: 'luxury-sheet-sets',
      regularPrice: 2450,
      salePrice: 1990,
      isFeatured: true,
      isBestSeller: true,
      isNewArrival: false,
      ratingAvg: 4.9,
      reviewCount: 28,
      popularityScore: 98,
      lowStockThreshold: 5,
      images: ['/images/products/bedsheet-set.jpg', '/images/hero-bedroom.jpg'],
      en: {
        name: 'Royal Egyptian Cotton Sheet Set (400 TC)',
        shortDescription: 'Ultra-soft 400-thread-count long-staple Egyptian cotton sateen sheet set with deep-pocket fitted sheet.',
        fullDescription: 'Crafted from 100% long-staple Egyptian cotton in a lustrous 400-thread-count sateen weave, the Royal Sheet Set brings five-star hotel comfort to your bedroom. Naturally breathable, cool to the touch, and finished with double-stitched hems.',
        specs: JSON.stringify({ Material: '100% Long-Staple Egyptian Cotton', ThreadCount: '400 TC Sateen', Pieces: '1 Fitted Sheet, 1 Flat Sheet, 2 Pillowcases', Care: 'Machine wash warm, tumble dry low' }),
      },
      ar: {
        name: 'طقم ملاية قطن مصري ملكي (400 فتلة)',
        shortDescription: 'طقم ملاية من القطن المصري طويل التيلة بـ 400 فتلة ناعمة مع ملاية بأستيك عميقة.',
        fullDescription: 'مصنوع من القطن المصري طويل التيلة بنسبة 100% بنسيج ساتان فاخر 400 فتلة يمنحك راحة الفنادق الخمس نجوم. خامة مسامية باردة على البشرة ومخيطة بعناية فائقة.',
        specs: JSON.stringify({ 'الخامة': 'قطن مصري طويل التيلة 100%', 'عدد الفتلات': '400 فتلة ساتان', 'المحتويات': 'ملاية بأستيك + ملاية مسطحة + 2 كيس مخدة', 'العناية': 'غسيل آلي بماء فاتر' }),
      },
      variants: [
        { sku: 'HS-BS-1001-KG-IV', size: 'King (200x200)', colorNameEn: 'Warm Ivory', colorNameAr: 'عاجي دافئ', colorHex: '#F8F5EF', price: 2450, salePrice: 1990, stockQuantity: 18, isDefault: true },
        { sku: 'HS-BS-1001-QN-IV', size: 'Queen (160x200)', colorNameEn: 'Warm Ivory', colorNameAr: 'عاجي دافئ', colorHex: '#F8F5EF', price: 2150, salePrice: 1790, stockQuantity: 12, isDefault: false },
        { sku: 'HS-BS-1001-KG-NV', size: 'King (200x200)', colorNameEn: 'Midnight Navy', colorNameAr: 'كحلي ليلي', colorHex: '#0D1B4C', price: 2450, salePrice: 1990, stockQuantity: 4, isDefault: false },
      ],
    },
    {
      slug: 'hotel-gold-piped-duvet-cover-set',
      sku: 'HS-DV-2001',
      categorySlug: 'quilt-cover',
      subcategorySlug: 'premium-duvet-covers',
      regularPrice: 3200,
      salePrice: 2690,
      isFeatured: true,
      isBestSeller: true,
      isNewArrival: true,
      ratingAvg: 4.8,
      reviewCount: 19,
      popularityScore: 92,
      lowStockThreshold: 5,
      images: ['/images/products/duvet-set.jpg', '/images/hero-bedroom.jpg'],
      en: {
        name: 'Hotel Signature Gold-Piped Duvet Cover Set',
        shortDescription: 'Crisp percale duvet cover featuring tailored champagne-gold piping and corner ties.',
        fullDescription: 'Designed for effortless elegance, our Hotel Signature Duvet Cover Set pairs crisp breathable cotton with refined champagne-gold Oxford borders and hidden YKK zipper closure.',
        specs: JSON.stringify({ Material: '100% Combed Egyptian Cotton', Weave: 'Crisp Percale 350 TC', Pieces: '1 Duvet Cover, 2 Oxford Pillow Shams', Closure: 'Hidden Zipper & Corner Ties' }),
      },
      ar: {
        name: 'طقم غطاء لحاف فندقي بحواف ذهبية',
        shortDescription: 'غطاء لحاف قطني فاخر بتطريز ذهبي أنيق وسوستة مخفية وأربطة تثبيت داخلية.',
        fullDescription: 'مصمم بأناقة فندقية راقية تجمع بين القطن المصري الممشط والحواف الذهبية الأنيقة مع سوستة مخفية عالية الجودة.',
        specs: JSON.stringify({ 'الخامة': 'قطن مصري ممشط 100%', 'النسيج': 'بيركال 350 فتلة', 'المحتويات': 'غطاء لحاف + 2 كيس خددية أوكسفورد', 'الإغلاق': 'سوستة مخفية' }),
      },
      variants: [
        { sku: 'HS-DV-2001-KG-WH', size: 'King (240x260)', colorNameEn: 'Pure White / Gold', colorNameAr: 'أبيض / ذهبي', colorHex: '#FFFFFF', price: 3200, salePrice: 2690, stockQuantity: 14, isDefault: true },
        { sku: 'HS-DV-2001-QN-WH', size: 'Queen (220x240)', colorNameEn: 'Pure White / Gold', colorNameAr: 'أبيض / ذهبي', colorHex: '#FFFFFF', price: 2900, salePrice: 2450, stockQuantity: 9, isDefault: false },
      ],
    },
    {
      slug: 'baffle-box-winter-down-alternative-quilt',
      sku: 'HS-QT-3001',
      categorySlug: 'quilt',
      subcategorySlug: 'supreme-quilts',
      regularPrice: 3800,
      salePrice: 3250,
      isFeatured: true,
      isBestSeller: false,
      isNewArrival: true,
      ratingAvg: 5.0,
      reviewCount: 15,
      popularityScore: 88,
      lowStockThreshold: 5,
      images: ['/images/products/winter-comforter.jpg', '/images/hero-bedroom.jpg'],
      en: {
        name: 'Baffle-Box Winter Microfiber Quilt',
        shortDescription: 'Reversible charcoal & ivory winter comforter with even baffle-box fill distribution.',
        fullDescription: 'Stay cocooned in warmth without heavy bulk. Our Baffle-Box Winter Quilt features 350 GSM hollow-siliconized microfiber fill inside a velvety brushed shell.',
        specs: JSON.stringify({ Fill: '350 GSM Siliconized Hollow Fiber', Shell: 'Double-Brushed Microfiber', Stitching: 'True Baffle-Box', Season: 'Winter / Cold Nights' }),
      },
      ar: {
        name: 'لحاف شتوي مبطن بنظام المربعات',
        shortDescription: 'لحاف شتوي بوجهين (فحمي وعاجي) محشو مايكروفايبر متساوي التوزيع لدفء مثالي.',
        fullDescription: 'استمتع بدفء مثالي بدون ثقل زائد. يتميز بحشوة مايكروفايبر سيليكون 350 جم داخل غلاف ناعم مخملي.',
        specs: JSON.stringify({ 'الحشوة': 'مايكروفايبر سيليكون 350 جم', 'الغلاف': 'مايكروفايبر ناعم', 'التصميم': 'خياطة مربعات مانعة للتكتل', 'الموسم': 'شتوي' }),
      },
      variants: [
        { sku: 'HS-QT-3001-KG-CH', size: 'King (240x260)', colorNameEn: 'Charcoal / Ivory', colorNameAr: 'فحمي / عاجي', colorHex: '#282522', price: 3800, salePrice: 3250, stockQuantity: 3, isDefault: true },
        { sku: 'HS-QT-3001-TW-CH', size: 'Single (160x220)', colorNameEn: 'Charcoal / Ivory', colorNameAr: 'فحمي / عاجي', colorHex: '#282522', price: 2800, salePrice: 2390, stockQuantity: 11, isDefault: false },
      ],
    },
    {
      slug: 'hotel-cloud-memory-foam-pillow-pair',
      sku: 'HS-PL-4001',
      categorySlug: 'pillows',
      subcategorySlug: 'memory-foam-pillows',
      regularPrice: 1450,
      salePrice: 1190,
      isFeatured: true,
      isBestSeller: true,
      isNewArrival: false,
      ratingAvg: 4.9,
      reviewCount: 41,
      popularityScore: 95,
      lowStockThreshold: 6,
      images: ['/images/products/pillows-topper.jpg'],
      en: {
        name: 'Hotel Cloud Cervical & Memory Foam Pillow (Set of 2)',
        shortDescription: 'Adaptive shredded memory foam pillows wrapped in breathable quilted Egyptian cotton.',
        fullDescription: 'Engineered for side, back, and stomach sleepers. Features a removable, washable 300 TC cotton outer cover and CertiPUR-certified adaptive foam core.',
        specs: JSON.stringify({ Core: 'Shredded Cooling Memory Foam', Cover: 'Removable Zippered Cotton', Dimensions: '50 x 70 cm', Pack: 'Set of 2 Pillows' }),
      },
      ar: {
        name: 'طقم مخدات ميموري فوم فندقية (قطعتين)',
        shortDescription: 'مخدات ميموري فوم تتكيف مع انحناء الرقبة مع غلاف قطني قابل للغسل.',
        fullDescription: 'مصممة لجميع وضعيات النوم مع غلاف خارجي من القطن المصري 300 فتلة قابل للفك والغسل.',
        specs: JSON.stringify({ 'الحشوة': 'ميموري فوم مبشور بارد', 'الغلاف': 'قطن بسوستة قابل للغسل', 'المقاس': '50 × 70 سم', 'العدد': '2 مخدة' }),
      },
      variants: [
        { sku: 'HS-PL-4001-STD-WH', size: '50x70 cm (Pair)', colorNameEn: 'Crisp White', colorNameAr: 'أبيض ناصع', colorHex: '#FFFFFF', price: 1450, salePrice: 1190, stockQuantity: 24, isDefault: true },
      ],
    },
    {
      slug: 'diamond-quilted-mattress-topper',
      sku: 'HS-MT-5001',
      categorySlug: 'bed-mattresses',
      subcategorySlug: 'mattress-toppers',
      regularPrice: 2950,
      salePrice: 2490,
      isFeatured: false,
      isBestSeller: true,
      isNewArrival: true,
      ratingAvg: 4.7,
      reviewCount: 12,
      popularityScore: 84,
      lowStockThreshold: 4,
      images: ['/images/products/pillows-topper.jpg'],
      en: {
        name: 'Diamond-Quilted Luxury Mattress Topper (8 cm)',
        shortDescription: 'Plush 8 cm hotel mattress topper that revitalizes any bed with cloud-soft support.',
        fullDescription: 'Transform your mattress instantly with 8 cm of lofted microfiber cushioning and deep elastic anchor straps that stay securely in place.',
        specs: JSON.stringify({ Thickness: '8 cm Plush Loft', Surface: '100% Cotton Percale', Straps: '4 Corner Heavy-Duty Elastic', Sizes: 'King / Queen' }),
      },
      ar: {
        name: 'توبر مرتبة فندقي فاخر (ارتفاع 8 سم)',
        shortDescription: 'توبر مرتبة مبطن بارتفاع 8 سم يمنح مرتبتك نعومة ودعم الفنادق الفاخرة.',
        fullDescription: 'جدد راحة سريرك فوراً مع توبر بارتفاع 8 سم وأربطة أستيك قوية في الزوايا الأربع.',
        specs: JSON.stringify({ 'الارتفاع': '8 سم', 'السطح': 'قطن بيركال 100%', 'التثبيت': 'أستيك في 4 زوايا' }),
      },
      variants: [
        { sku: 'HS-MT-5001-KG-WH', size: 'King (200x200)', colorNameEn: 'White', colorNameAr: 'أبيض', colorHex: '#FFFFFF', price: 2950, salePrice: 2490, stockQuantity: 8, isDefault: true },
        { sku: 'HS-MT-5001-QN-WH', size: 'Queen (160x200)', colorNameEn: 'White', colorNameAr: 'أبيض', colorHex: '#FFFFFF', price: 2650, salePrice: 2190, stockQuantity: 6, isDefault: false },
      ],
    },
    {
      slug: 'egyptian-cotton-spa-bathrobe-towel-set',
      sku: 'HS-BT-6001',
      categorySlug: 'fleeces-and-bathrobes',
      subcategorySlug: 'towel-sets',
      regularPrice: 2100,
      salePrice: 1750,
      isFeatured: true,
      isBestSeller: true,
      isNewArrival: true,
      ratingAvg: 4.9,
      reviewCount: 22,
      popularityScore: 91,
      lowStockThreshold: 5,
      images: ['/images/products/towels-bathrobe.jpg'],
      en: {
        name: 'Spa Waffle Bathrobe & 4-Piece Towel Set',
        shortDescription: 'Ultra-absorbent 650 GSM Egyptian cotton towels paired with a breathable waffle-weave bathrobe.',
        fullDescription: 'Bring the sanctuary of a luxury spa home. Includes 1 Unisex Waffle Bathrobe, 2 Bath Towels, and 2 Hand Towels woven from combed Egyptian cotton.',
        specs: JSON.stringify({ Weight: '650 GSM Towels / 380 GSM Robe', Material: '100% Egyptian Cotton', Included: '1 Robe + 2 Bath + 2 Hand Towels' }),
      },
      ar: {
        name: 'طقم روب حمام وافل و4 فوط قطن مصري',
        shortDescription: 'فوط قطن مصري عالية الامتصاص 650 جم مع روب حمام وافل أنيق.',
        fullDescription: 'اجعل حمامك واحة استجمام فاخرة مع روب حمام وافل و2 فوطة استحمام و2 فوطة يد من القطن المصري.',
        specs: JSON.stringify({ 'الكثافة': '650 جم للفوط', 'الخامة': 'قطن مصري 100%', 'المحتويات': 'روب + 2 فوطة كبيرة + 2 فوطة يد' }),
      },
      variants: [
        { sku: 'HS-BT-6001-L-IV', size: 'L / XL', colorNameEn: 'Warm Ivory', colorNameAr: 'عاجي دافئ', colorHex: '#F8F5EF', price: 2100, salePrice: 1750, stockQuantity: 15, isDefault: true },
        { sku: 'HS-BT-6001-M-BG', size: 'S / M', colorNameEn: 'Soft Beige', colorNameAr: 'بيج ناعم', colorHex: '#C8B79E', price: 2100, salePrice: 1750, stockQuantity: 2, isDefault: false },
      ],
    },
    {
      slug: 'elastic-fitted-cotton-sheet-set',
      sku: 'HS-BS-1002',
      categorySlug: 'bed-sheet',
      subcategorySlug: 'elastic-sheet-sets',
      regularPrice: 1350,
      salePrice: 1090,
      isFeatured: false,
      isBestSeller: false,
      isNewArrival: true,
      ratingAvg: 4.8,
      reviewCount: 10,
      popularityScore: 79,
      lowStockThreshold: 5,
      images: ['/images/products/bedsheet-set.jpg'],
      en: {
        name: 'Deep-Pocket Elastic Fitted Sheet & 2 Pillowcases',
        shortDescription: 'Snug 360-degree elastic fitted sheet designed for mattresses up to 35 cm thick.',
        fullDescription: 'Never wake up to bunched-up sheets again. Our 360-degree heavy elastic band hugs mattresses up to 35 cm deep.',
        specs: JSON.stringify({ Material: '100% Egyptian Cotton', Depth: '35 cm Deep Pocket', Pieces: '1 Fitted Sheet + 2 Pillowcases' }),
      },
      ar: {
        name: 'طقم ملاية أستيك عميقة مع 2 كيس مخدة',
        shortDescription: 'ملاية بأستيك دائري 360 درجة تناسب المراتب حتى ارتفاع 35 سم.',
        fullDescription: 'ثبات تام طوال الليل بفضل الأستيك الدائري القوي المصمم للمراتب العالية حتى 35 سم.',
        specs: JSON.stringify({ 'الخامة': 'قطن مصري 100%', 'الارتفاع': '35 سم', 'المحتويات': 'ملاية بأستيك + 2 كيس مخدة' }),
      },
      variants: [
        { sku: 'HS-BS-1002-KG-BG', size: 'King (200x200)', colorNameEn: 'Soft Beige', colorNameAr: 'بيج ناعم', colorHex: '#C8B79E', price: 1350, salePrice: 1090, stockQuantity: 20, isDefault: true },
        { sku: 'HS-BS-1002-QN-NV', size: 'Queen (160x200)', colorNameEn: 'Navy Blue', colorNameAr: 'أزرق كحلي', colorHex: '#0D1B4C', price: 1200, salePrice: 990, stockQuantity: 11, isDefault: false },
      ],
    },
    {
      slug: 'all-season-summer-breeze-quilt',
      sku: 'HS-QT-3002',
      categorySlug: 'quilt',
      subcategorySlug: 'summer-quilts',
      regularPrice: 2200,
      salePrice: null,
      isFeatured: false,
      isBestSeller: false,
      isNewArrival: true,
      ratingAvg: 4.7,
      reviewCount: 7,
      popularityScore: 74,
      lowStockThreshold: 5,
      images: ['/images/products/duvet-set.jpg'],
      en: {
        name: 'Summer Breeze Lightweight AC Quilt',
        shortDescription: 'Cooling, breathable lightweight quilt ideal for air-conditioned rooms and warm nights.',
        fullDescription: 'Specially crafted for summer and air-conditioned bedrooms, offering airy softness without overheating.',
        specs: JSON.stringify({ Fill: '180 GSM Cooling Microfiber', Outer: '100% Cotton', Size: '230 x 250 cm' }),
      },
      ar: {
        name: 'لحاف صيفي خفيف للتكييف',
        shortDescription: 'لحاف صيفي خفيف وبارد مثالي للغرف المكيفة وليالي الصيف.',
        fullDescription: 'مصمم خصيصاً لفصل الصيف والغرف المكيفة ليمنحك تهوية مثالية ونعومة فائقة.',
        specs: JSON.stringify({ 'الحشوة': 'مايكروفايبر خفيف 180 جم', 'الغلاف': 'قطن 100%', 'المقاس': '230 × 250 سم' }),
      },
      variants: [
        { sku: 'HS-QT-3002-KG-IV', size: 'King (230x250)', colorNameEn: 'Ivory', colorNameAr: 'عاجي', colorHex: '#F8F5EF', price: 2200, salePrice: null, stockQuantity: 16, isDefault: true },
      ],
    },
  ];

  const createdProducts: Array<{ id: number; name: string; sku: string; variantId: number; price: number }> = [];

  for (const p of demoProducts) {
    const existing = await prisma.product.findUnique({ where: { slug: p.slug } });
    if (existing) {
      const firstVar = await prisma.productVariant.findFirst({ where: { productId: existing.id } });
      if (firstVar) {
        createdProducts.push({
          id: existing.id,
          name: p.en.name,
          sku: firstVar.sku,
          variantId: firstVar.id,
          price: Number(firstVar.salePrice ?? firstVar.price),
        });
      }
      continue;
    }

    const created = await prisma.product.create({
      data: {
        slug: p.slug,
        sku: p.sku,
        categoryId: catIds[p.categorySlug],
        subcategoryId: catIds[p.subcategorySlug],
        regularPrice: p.regularPrice,
        salePrice: p.salePrice,
        status: 'PUBLISHED',
        isFeatured: p.isFeatured,
        isBestSeller: p.isBestSeller,
        isNewArrival: p.isNewArrival,
        ratingAvg: p.ratingAvg,
        reviewCount: p.reviewCount,
        popularityScore: p.popularityScore,
        lowStockThreshold: p.lowStockThreshold,
        translations: {
          create: [
            {
              locale: 'en',
              name: p.en.name,
              shortDescription: p.en.shortDescription,
              fullDescription: p.en.fullDescription,
              specifications: p.en.specs,
              seoTitle: `${p.en.name} | Home Station`,
              seoDescription: p.en.shortDescription,
            },
            {
              locale: 'ar',
              name: p.ar.name,
              shortDescription: p.ar.shortDescription,
              fullDescription: p.ar.fullDescription,
              specifications: p.ar.specs,
              seoTitle: `${p.ar.name} | هوم ستيشن`,
              seoDescription: p.ar.shortDescription,
            },
          ],
        },
        images: {
          create: p.images.map((url, idx) => ({
            url,
            altText: p.en.name,
            sortOrder: idx,
            isFeatured: idx === 0,
          })),
        },
      },
    });

    for (const v of p.variants) {
      const variant = await prisma.productVariant.create({
        data: {
          productId: created.id,
          sku: v.sku,
          size: v.size,
          colorNameEn: v.colorNameEn,
          colorNameAr: v.colorNameAr,
          colorHex: v.colorHex,
          price: v.price,
          salePrice: v.salePrice,
          stockQuantity: v.stockQuantity,
          isDefault: v.isDefault,
        },
      });

      const inv = await prisma.inventory.create({
        data: {
          productId: created.id,
          variantId: variant.id,
          quantityOnHand: v.stockQuantity,
          lowStockThreshold: p.lowStockThreshold,
        },
      });

      await prisma.inventoryMovement.create({
        data: {
          inventoryId: inv.id,
          changeAmount: v.stockQuantity,
          previousQty: 0,
          newQty: v.stockQuantity,
          reason: 'INITIAL_STOCK',
          referenceType: 'MANUAL',
          note: 'Initial demo seed stock',
          actorUserId: adminUser.id,
        },
      });

      if (v.isDefault) {
        createdProducts.push({
          id: created.id,
          name: p.en.name,
          sku: variant.sku,
          variantId: variant.id,
          price: Number(v.salePrice ?? v.price),
        });
      }
    }

    // Seed an approved review
    await prisma.review.create({
      data: {
        productId: created.id,
        userId: createdCustomers[0]?.id,
        authorName: 'Nadia Hassan',
        rating: 5,
        comment: 'Exceptional Egyptian cotton quality and fast delivery in Cairo. Looks even better in person!',
        status: 'APPROVED',
      },
    });
  }

  // 5. Coupons
  const coupons = [
    { code: 'WELCOME10', discountType: 'PERCENTAGE', discountValue: 10, minOrderAmount: 500, maxDiscount: 500, usageLimit: 500, perUserLimit: 1, isActive: true },
    { code: 'HOMESTATION15', discountType: 'PERCENTAGE', discountValue: 15, minOrderAmount: 2000, maxDiscount: 800, usageLimit: 200, perUserLimit: 2, isActive: true },
    { code: 'SAVE200', discountType: 'FIXED', discountValue: 200, minOrderAmount: 1500, maxDiscount: 200, usageLimit: 100, perUserLimit: 1, isActive: true },
  ];
  for (const c of coupons) {
    await prisma.coupon.upsert({
      where: { code: c.code },
      update: {},
      create: c,
    });
  }

  // 6. Shipping Zones
  const existingZones = await prisma.shippingZone.count();
  if (existingZones === 0) {
    await prisma.shippingZone.createMany({
      data: [
        { nameEn: 'Cairo & Giza', nameAr: 'القاهرة والجيزة', governorate: 'Cairo', baseFee: 65, freeAbove: 3000, etaDays: '1-2 business days' },
        { nameEn: 'Alexandria', nameAr: 'الإسكندرية', governorate: 'Alexandria', baseFee: 85, freeAbove: 3000, etaDays: '2-3 business days' },
        { nameEn: 'Delta & Canal Cities', nameAr: 'الدلتا ومدن القناة', governorate: 'Delta', baseFee: 95, freeAbove: 3500, etaDays: '2-4 business days' },
        { nameEn: 'Upper Egypt & Red Sea', nameAr: 'الصعيد والبحر الأحمر', governorate: 'Upper Egypt', baseFee: 120, freeAbove: 4000, etaDays: '3-5 business days' },
      ],
    });
  }

  // 7. Banners & Homepage Sections
  const bannerCount = await prisma.banner.count();
  if (bannerCount === 0) {
    await prisma.banner.createMany({
      data: [
        {
          placement: 'HERO',
          titleEn: 'Luxury Egyptian Cotton For Every Bedroom',
          titleAr: 'قطن مصري فاخر لكل غرفة نوم',
          subtitleEn: 'Experience hotel-grade bedding, breathable linens, and tailored comfort crafted for Egyptian homes.',
          subtitleAr: 'استمتع بمفروشات فندقية فاخرة، قطن مصري ناعم، وتصميمات عصرية تمنح منزلك الدفء والأناقة.',
          ctaTextEn: 'Shop Collection',
          ctaTextAr: 'تسوق المجموعة',
          ctaLink: '/shop',
          imageUrl: '/images/hero-bedroom.jpg',
          sortOrder: 1,
          isActive: true,
        },
        {
          placement: 'PROMO_MID',
          titleEn: 'Hotel Bedding Collection — Up to 20% Off',
          titleAr: 'مجموعة المفروشات الفندقية — خصم حتى 20%',
          subtitleEn: 'Upgrade your sleep sanctuary with 400 TC Egyptian cotton sheets and baffle-box quilts.',
          subtitleAr: 'جدد غرفة نومك بأطقم ملايات 400 فتلة وألحفة فندقية مريحة.',
          ctaTextEn: 'Explore Offers',
          ctaTextAr: 'اكتشف العروض',
          ctaLink: '/shop?sale=true',
          imageUrl: '/images/products/duvet-set.jpg',
          sortOrder: 1,
          isActive: true,
        },
        {
          placement: 'INSTAGRAM',
          titleEn: '@home.station23 — Morning Linen',
          titleAr: '@home.station23 — أناقة الصباح',
          imageUrl: '/images/hero-bedroom.jpg',
          ctaLink: 'https://www.instagram.com/home.station23',
          sortOrder: 1,
          isActive: true,
        },
        {
          placement: 'INSTAGRAM',
          titleEn: '@home.station23 — Folded Ivory Sets',
          titleAr: '@home.station23 — أطقم عاجية ناعمة',
          imageUrl: '/images/products/bedsheet-set.jpg',
          ctaLink: 'https://www.instagram.com/home.station23',
          sortOrder: 2,
          isActive: true,
        },
        {
          placement: 'INSTAGRAM',
          titleEn: '@home.station23 — Gold Piped Duvets',
          titleAr: '@home.station23 — أغطية لحاف ذهبية',
          imageUrl: '/images/products/duvet-set.jpg',
          ctaLink: 'https://www.instagram.com/home.station23',
          sortOrder: 3,
          isActive: true,
        },
        {
          placement: 'INSTAGRAM',
          titleEn: '@home.station23 — Spa Towels & Robes',
          titleAr: '@home.station23 — فوط وأرواب سبا',
          imageUrl: '/images/products/towels-bathrobe.jpg',
          ctaLink: 'https://www.instagram.com/home.station23',
          sortOrder: 4,
          isActive: true,
        },
      ],
    });
  }

  await prisma.homepageSection.upsert({
    where: { key: 'announcement' },
    update: {},
    create: {
      key: 'announcement',
      titleEn: 'Free shipping on orders above 3,000 EGP • Use WELCOME10 for 10% off your first order',
      titleAr: 'شحن مجاني للطلبات فوق 3,000 ج.م • استخدم كود WELCOME10 لخصم 10% على أول طلب',
      isVisible: true,
      sortOrder: 1,
    },
  });

  // 8. Store Settings
  const settings: Array<[string, string]> = [
    ['store_name_en', 'Home Station'],
    ['store_name_ar', 'هوم ستيشن'],
    ['store_tagline_en', 'For Bedding and Linens'],
    ['store_tagline_ar', 'للمفروشات والبياضات'],
    ['store_email', 'homestation158@gmail.com'],
    ['store_phone', '01098336319'],
    ['store_whatsapp', '01098336319'],
    ['currency', 'EGP'],
    ['default_language', 'en'],
    ['default_shipping_fee', '65'],
    ['free_shipping_threshold', '3000'],
    ['tax_rate', '0'],
    ['bank_transfer_enabled', 'true'],
    ['facebook_url', 'https://www.facebook.com/homestat1on'],
    ['instagram_url', 'https://www.instagram.com/home.station23'],
  ];

  for (const [key, value] of settings) {
    await prisma.storeSetting.upsert({
      where: { key },
      update: {},
      create: { key, value },
    });
  }

  // 9. Demo Orders (for Dashboard charts & tables)
  const existingOrders = await prisma.order.count();
  if (existingOrders === 0 && createdProducts.length >= 3) {
    const sampleOrders = [
      {
        orderNumber: 'HS-2026-1001',
        userId: createdCustomers[0]?.id,
        customerName: 'Nadia Hassan',
        customerPhone: '01012345678',
        customerEmail: 'nadia.hassan@example.com',
        governorate: 'Cairo',
        city: 'New Cairo',
        detailedAddress: 'Fifth Settlement, District 3, Villa 14',
        status: 'DELIVERED',
        paymentMethod: 'COD',
        paymentStatus: 'PAID',
        subtotal: 4680,
        discountAmount: 0,
        shippingFee: 0,
        total: 4680,
        stockDeducted: true,
        items: [createdProducts[0], createdProducts[1]],
      },
      {
        orderNumber: 'HS-2026-1002',
        userId: createdCustomers[1]?.id,
        customerName: 'Omar Tarek',
        customerPhone: '01198765432',
        customerEmail: 'omar.tarek@example.com',
        governorate: 'Giza',
        city: 'Sheikh Zayed',
        detailedAddress: 'Beverly Hills Compound, Building 8, Apt 4',
        status: 'SHIPPED',
        paymentMethod: 'COD',
        paymentStatus: 'UNPAID',
        subtotal: 3250,
        discountAmount: 325,
        shippingFee: 0,
        total: 2925,
        stockDeducted: true,
        items: [createdProducts[2]],
      },
      {
        orderNumber: 'HS-2026-1003',
        userId: createdCustomers[2]?.id,
        customerName: 'Salma Mahmoud',
        customerPhone: '01234567890',
        customerEmail: 'salma.mahmoud@example.com',
        governorate: 'Alexandria',
        city: 'Smouha',
        detailedAddress: 'Victor Emmanuel Sq, Tower B, Floor 6',
        status: 'CONFIRMED',
        paymentMethod: 'BANK_TRANSFER',
        paymentStatus: 'PAID',
        subtotal: 1750,
        discountAmount: 0,
        shippingFee: 85,
        total: 1835,
        stockDeducted: true,
        items: [createdProducts[5] || createdProducts[3]],
      },
      {
        orderNumber: 'HS-2026-1004',
        userId: null,
        customerName: 'Karim Adel',
        customerPhone: '01055443322',
        customerEmail: 'karim.adel@example.com',
        governorate: 'Cairo',
        city: 'Maadi',
        detailedAddress: 'Degla, Street 215, Building 19',
        status: 'PENDING',
        paymentMethod: 'COD',
        paymentStatus: 'UNPAID',
        subtotal: 1190,
        discountAmount: 0,
        shippingFee: 65,
        total: 1255,
        stockDeducted: false,
        items: [createdProducts[3]],
      },
    ];

    for (const o of sampleOrders) {
      await prisma.order.create({
        data: {
          orderNumber: o.orderNumber,
          userId: o.userId,
          customerName: o.customerName,
          customerPhone: o.customerPhone,
          customerEmail: o.customerEmail,
          governorate: o.governorate,
          city: o.city,
          detailedAddress: o.detailedAddress,
          status: o.status,
          paymentMethod: o.paymentMethod,
          paymentStatus: o.paymentStatus,
          subtotal: o.subtotal,
          discountAmount: o.discountAmount,
          shippingFee: o.shippingFee,
          total: o.total,
          stockDeducted: o.stockDeducted,
          items: {
            create: o.items.map((item) => ({
              productId: item.id,
              variantId: item.variantId,
              productName: item.name,
              sku: item.sku,
              unitPrice: item.price,
              quantity: 1,
              lineTotal: item.price,
            })),
          },
          statusHistory: {
            create: {
              fromStatus: null,
              toStatus: o.status,
              note: 'Demo seeded order',
              changedById: adminUser.id,
            },
          },
        },
      });
    }
  }

  console.log('✅ Seed completed successfully!');
  console.log(`   Admin Email: ${adminEmail}`);
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
