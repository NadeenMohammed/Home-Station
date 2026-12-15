import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const quiltCat = await prisma.category.findUnique({ where: { slug: 'quilt' } });
  if (quiltCat) {
    const fixed = await prisma.product.updateMany({
      where: {
        slug: {
          in: [
            'supreme-fiber-quilt-winter',
            'microfiber-quilt-an-alternative-to-feathers',
            'a-quilt-made-of-soft-fluff',
            'supreme-fiber-quilt-summer',
          ],
        },
      },
      data: { categoryId: quiltCat.id, subcategoryId: null },
    });
    console.log('Reassigned quilts to quilt category:', fixed.count);
  }

  const totalProducts = await prisma.product.count();
  const totalMedia = await prisma.mediaAsset.count();
  const extImages = await prisma.productImage.count({ where: { url: { contains: 'comfybed' } } });
  const extVars = await prisma.productVariant.count({ where: { imageUrl: { contains: 'comfybed' } } });
  console.log({ totalProducts, totalMedia, externalComfybedImages: extImages, externalComfybedVariants: extVars });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
