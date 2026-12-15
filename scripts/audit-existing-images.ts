import { PrismaClient } from '@prisma/client';
import fs from 'fs';
import path from 'path';

const prisma = new PrismaClient();

async function main() {
  const products = await prisma.product.findMany({
    include: {
      translations: true,
      images: { orderBy: { sortOrder: 'asc' } },
      variants: true,
      category: { include: { translations: true } },
    },
    orderBy: { id: 'asc' },
  });

  const media = await prisma.mediaAsset.findMany({ orderBy: { id: 'asc' } });
  const categories = await prisma.category.findMany({ include: { translations: true } });

  const publicDir = path.join(process.cwd(), 'public');
  const findFiles = (dir: string): string[] => {
    if (!fs.existsSync(dir)) return [];
    let res: string[] = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) res = res.concat(findFiles(full));
      else res.push(full);
    }
    return res;
  };
  const allPublicFiles = findFiles(publicDir);
  const logoFiles = allPublicFiles.filter((f) => f.toLowerCase().includes('logo'));

  const productReport = products.map((p) => {
    const enName = p.translations.find((t) => t.locale === 'en')?.name || p.slug;
    const arName = p.translations.find((t) => t.locale === 'ar')?.name || '';
    const catEn = p.category?.translations.find((t) => t.locale === 'en')?.name || '';
    return {
      id: p.id,
      slug: p.slug,
      sku: p.sku,
      enName,
      arName,
      category: catEn,
      images: p.images.map((img) => {
        const localPath = img.url.startsWith('http') ? null : path.join(publicDir, img.url.replace(/^\//, ''));
        const exists = localPath ? fs.existsSync(localPath) : null;
        const bytes = localPath && exists ? fs.statSync(localPath).size : null;
        return { id: img.id, url: img.url, isFeatured: img.isFeatured, exists, bytes };
      }),
      variants: p.variants.map((v) => {
        const localPath = v.imageUrl && !v.imageUrl.startsWith('http') ? path.join(publicDir, v.imageUrl.replace(/^\//, '')) : null;
        const exists = localPath ? fs.existsSync(localPath) : null;
        return { id: v.id, sku: v.sku, size: v.size, color: v.colorNameEn, colorAr: v.colorNameAr, imageUrl: v.imageUrl, exists };
      }),
    };
  });

  const summary = {
    totalProducts: products.length,
    totalCategories: categories.length,
    totalMediaAssets: media.length,
    totalPublicFiles: allPublicFiles.length,
    logoFiles: logoFiles.map((f) => path.relative(publicDir, f).replace(/\\/g, '/')),
    productsWithZeroImages: productReport.filter((p) => p.images.length === 0).map((p) => p.slug),
    missingLocalImages: productReport.flatMap((p) =>
      p.images.filter((i) => i.exists === false).map((i) => ({ slug: p.slug, url: i.url }))
    ),
    externalImages: productReport.flatMap((p) =>
      p.images.filter((i) => i.exists === null).map((i) => ({ slug: p.slug, url: i.url }))
    ),
    products: productReport,
  };

  const outPath = path.join(process.cwd(), 'scripts', 'existing-images-audit.json');
  fs.writeFileSync(outPath, JSON.stringify(summary, null, 2));
  console.log('Audit written to:', outPath);
  console.log('Total DB products:', summary.totalProducts);
  console.log('Total MediaAssets:', summary.totalMediaAssets);
  console.log('Logo files:', summary.logoFiles);
  console.log('Products with 0 images:', summary.productsWithZeroImages.length);
  console.log('Missing local images:', summary.missingLocalImages.length);
  console.log('External images:', summary.externalImages.length);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
