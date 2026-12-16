import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  try {
    await prisma.$executeRawUnsafe(`ALTER TABLE shipping_zones ADD COLUMN cities TEXT NULL`);
    console.log('Added cities column to shipping_zones');
  } catch (err: any) {
    if (String(err?.message || '').includes('Duplicate column') || String(err?.message || '').includes('1060')) {
      console.log('cities column already exists on shipping_zones');
    } else {
      throw err;
    }
  }
}

main().finally(() => prisma.$disconnect());
