import crypto from 'crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { prisma } from '../_lib/prisma.js';
import { getAuthUser, hasRole, logAdminActivity } from '../_lib/auth.js';
import { ok, badRequest, unauthorized, forbidden, methodNotAllowed, serverError } from '../_lib/http.js';

const BUILTIN_MEDIA = [
  { id: -1, fileName: 'hero-bedroom.jpg', url: '/images/hero-bedroom.jpg', folder: 'studio', createdAt: new Date().toISOString() },
  { id: -2, fileName: 'bedsheet-set.jpg', url: '/images/products/bedsheet-set.jpg', folder: 'studio', createdAt: new Date().toISOString() },
  { id: -3, fileName: 'duvet-set.jpg', url: '/images/products/duvet-set.jpg', folder: 'studio', createdAt: new Date().toISOString() },
  { id: -4, fileName: 'winter-comforter.jpg', url: '/images/products/winter-comforter.jpg', folder: 'studio', createdAt: new Date().toISOString() },
  { id: -5, fileName: 'pillows-topper.jpg', url: '/images/products/pillows-topper.jpg', folder: 'studio', createdAt: new Date().toISOString() },
  { id: -6, fileName: 'towels-bathrobe.jpg', url: '/images/products/towels-bathrobe.jpg', folder: 'studio', createdAt: new Date().toISOString() },
  { id: -7, fileName: 'navy-duvet-set.jpg', url: '/images/products/navy-duvet-set.jpg', folder: 'studio', createdAt: new Date().toISOString() },
  { id: -8, fileName: 'champagne-pillowcases.jpg', url: '/images/products/champagne-pillowcases.jpg', folder: 'studio', createdAt: new Date().toISOString() },
  { id: -9, fileName: 'fleece-throw.jpg', url: '/images/products/fleece-throw.jpg', folder: 'studio', createdAt: new Date().toISOString() },
];

/**
 * Media Library & Upload Endpoint:
 * - GET /api/upload -> Lists all uploaded MediaAssets + built-in studio assets
 * - POST /api/upload -> Uploads to Cloudinary (if configured) or stores dataUrl, and records in media_assets
 * - DELETE /api/upload?id=123 -> Deletes a MediaAsset record
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  const user = await getAuthUser(req);
  if (!user) return unauthorized(res);
  if (!hasRole(user.role, ['ADMIN', 'INVENTORY_MANAGER'])) return forbidden(res);

  if (req.method === 'GET') {
    try {
      const assets = await prisma.mediaAsset.findMany({
        orderBy: { createdAt: 'desc' },
      });
      return ok(res, { media: [...assets, ...BUILTIN_MEDIA] });
    } catch (err) {
      return serverError(res, err);
    }
  }

  if (req.method === 'POST') {
    try {
      const {
        dataUrl,
        fileName = `image-${Date.now()}.png`,
        mimeType = 'image/png',
        sizeBytes = null,
        folder = 'home-station',
      } = req.body || {};

      if (!dataUrl || typeof dataUrl !== 'string') {
        return badRequest(res, 'Image dataUrl or URL is required');
      }

      const allowedMimes = new Set([
        'image/jpeg',
        'image/jpg',
        'image/png',
        'image/webp',
        'image/avif',
      ]);
      if (mimeType && !allowedMimes.has(String(mimeType).toLowerCase())) {
        return badRequest(res, 'Only JPG, JPEG, PNG, WebP, and AVIF images are allowed');
      }
      if (sizeBytes && Number(sizeBytes) > 10 * 1024 * 1024) {
        return badRequest(res, 'Image size must be 10MB or smaller');
      }

      let finalUrl = dataUrl;
      let provider = 'local-media';

      const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
      const apiKey = process.env.CLOUDINARY_API_KEY;
      const apiSecret = process.env.CLOUDINARY_API_SECRET;

      if (cloudName && apiKey && apiSecret) {
        const timestamp = Math.floor(Date.now() / 1000);
        const signatureBase = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
        const signature = crypto.createHash('sha1').update(signatureBase).digest('hex');

        const formData = new URLSearchParams();
        formData.append('file', dataUrl);
        formData.append('api_key', apiKey);
        formData.append('timestamp', String(timestamp));
        formData.append('folder', folder);
        formData.append('signature', signature);

        const uploadRes = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
          method: 'POST',
          body: formData,
        });
        const json = (await uploadRes.json()) as { secure_url?: string; error?: { message: string } };
        if (!uploadRes.ok || !json.secure_url) {
          return badRequest(res, json.error?.message || 'Cloudinary upload failed');
        }
        finalUrl = json.secure_url;
        provider = 'cloudinary';
      }

      const asset = await prisma.mediaAsset.create({
        data: {
          fileName: String(fileName).slice(0, 255),
          url: finalUrl,
          mimeType: mimeType ? String(mimeType) : null,
          sizeBytes: sizeBytes ? Number(sizeBytes) : null,
          folder: String(folder),
        },
      });

      await logAdminActivity(req, user.id, 'UPLOAD_MEDIA', 'MEDIA', asset.id, asset.fileName);
      return ok(res, { url: finalUrl, asset, provider });
    } catch (err) {
      return serverError(res, err);
    }
  }

  if (req.method === 'DELETE') {
    try {
      const id = Number(req.query.id || req.body?.id);
      if (!Number.isInteger(id) || id <= 0) {
        return badRequest(res, 'Built-in assets cannot be deleted; provide a valid uploaded media ID.');
      }
      await prisma.mediaAsset.delete({ where: { id } });
      await logAdminActivity(req, user.id, 'DELETE_MEDIA', 'MEDIA', id);
      return ok(res, { deleted: true });
    } catch (err) {
      return serverError(res, err);
    }
  }

  return methodNotAllowed(res, ['GET', 'POST', 'DELETE']);
}
