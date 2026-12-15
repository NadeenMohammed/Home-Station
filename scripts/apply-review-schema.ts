import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const ping = await prisma.$queryRawUnsafe('SELECT 1 AS ok');
  console.log('TiDB Ping:', ping);

  const stmts = [
    `ALTER TABLE reviews MODIFY COLUMN product_id INT NULL`,
    `ALTER TABLE reviews ADD COLUMN source VARCHAR(30) NOT NULL DEFAULT 'STOREFRONT'`,
    `ALTER TABLE reviews ADD COLUMN source_url VARCHAR(500) NULL`,
    `ALTER TABLE reviews ADD COLUMN review_date VARCHAR(60) NULL`,
    `ALTER TABLE reviews ADD COLUMN show_on_home BOOLEAN NOT NULL DEFAULT FALSE`,
    `UPDATE reviews SET show_on_home = TRUE WHERE status = 'APPROVED'`,
  ];

  for (const sql of stmts) {
    try {
      await prisma.$executeRawUnsafe(sql);
      console.log('Applied:', sql);
    } catch (err: any) {
      if (String(err?.message || '').includes('Duplicate column') || String(err?.message || '').includes('1060')) {
        console.log('Already exists, skipped:', sql);
      } else {
        console.warn('Warning on SQL:', sql, err?.message || err);
      }
    }
  }
}

main()
  .catch((e) => {
    console.error('Failed:', e?.message || e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
