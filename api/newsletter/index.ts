import type { VercelRequest, VercelResponse } from '@vercel/node';
import { prisma } from '../_lib/prisma.js';
import { created, badRequest, methodNotAllowed, serverError } from '../_lib/http.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST']);
  try {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const locale = req.body?.locale === 'ar' ? 'ar' : 'en';
    if (!email || !email.includes('@')) {
      return badRequest(res, 'Valid email address is required');
    }

    const subscriber = await prisma.newsletterSubscriber.upsert({
      where: { email },
      update: { isSubscribed: true, locale },
      create: { email, locale, isSubscribed: true },
    });

    return created(res, { subscriber });
  } catch (err) {
    return serverError(res, err);
  }
}
