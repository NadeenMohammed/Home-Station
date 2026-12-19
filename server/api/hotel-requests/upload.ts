import crypto from 'crypto';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { ok, badRequest, methodNotAllowed, serverError, checkRateLimit } from '../_lib/http.js';

const ALLOWED_EXTENSIONS = new Set(['pdf', 'jpg', 'jpeg', 'png', 'doc', 'docx', 'xls', 'xlsx']);
const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/jpg',
  'image/png',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/octet-stream',
]);

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return methodNotAllowed(res, ['POST']);
  }

  if (!checkRateLimit(req, 'hotel-request-upload', 25, 60_000)) {
    return badRequest(res, 'Too many uploads. Please wait a minute.');
  }

  try {
    const {
      dataUrl,
      fileName = 'document',
      mimeType = '',
      sizeBytes = 0,
    } = req.body || {};

    if (!dataUrl || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:')) {
      return badRequest(res, 'Valid file dataUrl is required');
    }

    const cleanFileName = String(fileName).trim().slice(0, 255);
    const ext = cleanFileName.split('.').pop()?.toLowerCase() || '';
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      return badRequest(
        res,
        'Unsupported file format. Allowed formats: PDF, JPG, JPEG, PNG, DOC, DOCX, XLS, XLSX.'
      );
    }

    if (mimeType && !ALLOWED_MIME_TYPES.has(String(mimeType).toLowerCase())) {
      return badRequest(res, 'Unsupported file MIME type.');
    }

    const maxBytes = 10 * 1024 * 1024;
    if (Number(sizeBytes) > maxBytes || dataUrl.length > 14 * 1024 * 1024) {
      return badRequest(res, 'File size must be 10MB or smaller.');
    }

    let finalUrl = dataUrl;
    let provider = 'inline-storage';

    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;

    if (cloudName && apiKey && apiSecret) {
      const folder = 'hotel-manufacturing-requests';
      const timestamp = Math.floor(Date.now() / 1000);
      const signatureBase = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
      const signature = crypto.createHash('sha1').update(signatureBase).digest('hex');

      const formData = new URLSearchParams();
      formData.append('file', dataUrl);
      formData.append('api_key', apiKey);
      formData.append('timestamp', String(timestamp));
      formData.append('folder', folder);
      formData.append('signature', signature);

      const uploadRes = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/auto/upload`, {
        method: 'POST',
        body: formData,
      });
      const json = (await uploadRes.json()) as { secure_url?: string; error?: { message: string } };
      if (!uploadRes.ok || !json.secure_url) {
        return badRequest(res, json.error?.message || 'Cloud upload failed');
      }
      finalUrl = json.secure_url;
      provider = 'cloudinary';
    }

    return ok(res, {
      fileName: cleanFileName,
      fileUrl: finalUrl,
      mimeType: mimeType ? String(mimeType) : null,
      sizeBytes: sizeBytes ? Number(sizeBytes) : null,
      provider,
    });
  } catch (err) {
    return serverError(res, err);
  }
}
