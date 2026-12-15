import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const SLUG_TO_SUB_ID: Record<string, number> = {
  'face-towel': 29,
  'towel-set': 31,
  'towel-set-copy': 31,
  'regular-sheet-set': 2,
  'elastic-sheet-set': 3,
  'duvet-cover-set': 7,
  'tape-duvet-cover-set': 9,
  'bath-towel': 28,
  'bathrobe': 27,
  'hand-towel': 30,
  'fluffy-pillow': 16,
  'supreme-fiber-pillow': 16,
  'memory-foam-neck-pillow': 18,
  'memory-foam-gel-pillow': 18,
  'hollow-pillow': 17,
  'memory-foam-contour-pillow': 18,
  'standard-memory-foam-pillow': 18,
  'microfiber-feather-alternative-pillow': 19,
  'mattress-topper-microfiber': 23,
  'soft-fiber-supreme-mattress': 25,
  'mattress-protector': 22,
  'memory-foam-mattress': 24,
  'supreme-fiber-quilt-winter': 11,
  'microfiber-quilt-an-alternative-to-feathers': 13,
  'a-quilt-made-of-soft-fluff': 14,
  'supreme-fiber-quilt-summer': 12,
  'velvet-quilt-cotton-sheet-set': 11,
};

async function main() {
  let updated = 0;
  for (const [slug, subcategoryId] of Object.entries(SLUG_TO_SUB_ID)) {
    const res = await prisma.product.updateMany({
      where: { slug, subcategoryId: null },
      data: { subcategoryId },
    });
    updated += res.count;
  }
  console.log('Updated subcategoryId on products:', updated);

  const cats = await prisma.category.findMany({
    where: { parentId: null, isActive: true },
    orderBy: { sortOrder: 'asc' },
    include: {
      translations: true,
      _count: { select: { products: { where: { status: 'PUBLISHED' } } } },
      children: {
        where: { isActive: true },
        orderBy: { sortOrder: 'asc' },
        include: {
          translations: true,
          _count: { select: { subProducts: { where: { status: 'PUBLISHED' } } } },
        },
      },
    },
  });

  for (const c of cats) {
    const en = c.translations.find((t) => t.locale === 'en')?.name;
    const subSum = c.children.reduce((acc, s) => acc + s._count.subProducts, 0);
    console.log(`${en}: total=${c._count.products}, subSum=${subSum}`);
    for (const s of c.children) {
      const sEn = s.translations.find((t) => t.locale === 'en')?.name;
      console.log(`   ${sEn}: ${s._count.subProducts}`);
    }
  }
}

main().finally(() => prisma.$disconnect());
