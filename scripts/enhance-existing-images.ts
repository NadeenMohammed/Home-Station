import { PrismaClient } from '@prisma/client';
import sharp from 'sharp';
import fs from 'fs';
import path from 'path';

const prisma = new PrismaClient();

async function createCornerBadgeBuffer(targetWidth: number, logoBuf: Buffer): Promise<Buffer> {
  // Badge width ~15% of image width, clamped cleanly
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

async function main() {
  const auditPath = path.join(process.cwd(), 'scripts', 'existing-images-audit.json');
  const audit = JSON.parse(fs.readFileSync(auditPath, 'utf-8'));

  const backupUploadsDir = path.join(process.cwd(), 'scripts', 'backups', 'uploads-original-2026-12-15');
  const livePublicDir = path.join(process.cwd(), 'public');
  const logoPath = path.join(livePublicDir, 'images', 'home-station-logo.png');
  const logoBuf = fs.readFileSync(logoPath);

  const uniqueUrls = new Set<string>();
  for (const p of audit.products) {
    for (const img of p.images) uniqueUrls.add(img.url);
    for (const v of p.variants) if (v.imageUrl) uniqueUrls.add(v.imageUrl);
  }

  const report: any[] = [];
  let enhancedCount = 0;

  for (const url of Array.from(uniqueUrls).sort()) {
    const relFromUploads = url.replace(/^\/uploads\//, '');
    const origPath = path.join(backupUploadsDir, relFromUploads);
    const destPath = path.join(livePublicDir, url.replace(/^\//, ''));

    if (!fs.existsSync(origPath)) {
      console.warn('Missing original backup:', origPath);
      continue;
    }

    const origBuf = fs.readFileSync(origPath);
    const meta = await sharp(origBuf).metadata();
    const origW = meta.width || 800;
    const origH = meta.height || 800;
    const minDim = Math.min(origW, origH);

    let targetW = origW;
    let targetH = origH;
    let upscaled = false;

    // Upscale low-resolution images cleanly to at least 1200px on shorter edge
    if (minDim < 1200) {
      const scale = 1200 / minDim;
      targetW = Math.round(origW * scale);
      targetH = Math.round(origH * scale);
      upscaled = true;
    }

    let pipeline = sharp(origBuf).rotate();
    if (upscaled) {
      pipeline = pipeline.resize(targetW, targetH, { kernel: 'lanczos3' });
    }

    // Gentle sharpening & subtle natural clarity boost without altering product colors
    pipeline = pipeline
      .sharpen(upscaled ? { sigma: 0.7, m1: 0.5, m2: 1.5 } : { sigma: 0.45, m1: 0.3, m2: 1.0 })
      .modulate({ brightness: 1.01, saturation: 1.02 });

    // Subtle Home Station corner badge in bottom-right
    const badgeBuf = await createCornerBadgeBuffer(targetW, logoBuf);
    const badgeMeta = await sharp(badgeBuf).metadata();
    const margin = Math.max(18, Math.round(Math.min(targetW, targetH) * 0.025));
    const left = Math.max(0, targetW - (badgeMeta.width || 150) - margin);
    const top = Math.max(0, targetH - (badgeMeta.height || 70) - margin);

    pipeline = pipeline.composite([{ input: badgeBuf, left, top }]);

    const ext = path.extname(destPath).toLowerCase();
    let outBuf: Buffer;
    if (ext === '.webp') {
      outBuf = await pipeline.webp({ quality: 90, effort: 5 }).toBuffer();
    } else if (ext === '.png') {
      outBuf = await pipeline.png({ compressionLevel: 8 }).toBuffer();
    } else {
      outBuf = await pipeline.jpeg({ quality: 92, mozjpeg: true }).toBuffer();
    }

    fs.mkdirSync(path.dirname(destPath), { recursive: true });
    fs.writeFileSync(destPath, outBuf);

    // Update MediaAsset sizeBytes if record exists
    await prisma.mediaAsset.updateMany({
      where: { url },
      data: { sizeBytes: outBuf.length },
    });

    enhancedCount++;
    report.push({
      url,
      origDimensions: `${origW}x${origH}`,
      newDimensions: `${targetW}x${targetH}`,
      upscaled,
      origBytes: origBuf.length,
      newBytes: outBuf.length,
    });
  }

  const reportPath = path.join(process.cwd(), 'scripts', 'backups', 'enhancement-report.json');
  fs.writeFileSync(reportPath, JSON.stringify({ enhancedCount, images: report }, null, 2));
  console.log(`Enhanced & branded ${enhancedCount} existing images. Report saved to ${reportPath}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
