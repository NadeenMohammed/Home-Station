import type { VercelRequest, VercelResponse } from '@vercel/node';
import { prisma } from '../_lib/prisma.js';
import { hashPassword, signToken, setAuthCookie } from '../_lib/auth.js';
import {
  created,
  badRequest,
  methodNotAllowed,
  serverError,
  checkRateLimit,
} from '../_lib/http.js';
import { registerSchema } from '../_lib/validation.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST']);
  if (!checkRateLimit(req, 'auth-register', 15, 60_000)) {
    return badRequest(res, 'Too many registration attempts. Please try again later.');
  }

  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      return badRequest(res, 'Validation failed', parsed.error.flatten());
    }

    const email = parsed.data.email.toLowerCase().trim();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return badRequest(res, 'An account with this email already exists');
    }

    const customerRole = await prisma.role.findUnique({ where: { name: 'CUSTOMER' } });
    if (!customerRole) {
      return serverError(res, new Error('CUSTOMER role not seeded'));
    }

    const user = await prisma.user.create({
      data: {
        email,
        name: parsed.data.name.trim(),
        phone: parsed.data.phone?.trim() || null,
        passwordHash: await hashPassword(parsed.data.password),
        roleId: customerRole.id,
        preferredLang: parsed.data.preferredLang || 'en',
      },
      include: { role: true },
    });

    const token = signToken({
      userId: user.id,
      email: user.email,
      role: user.role.name,
      name: user.name,
    });

    setAuthCookie(res, token);

    return created(res, {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        phone: user.phone,
        preferredLang: user.preferredLang,
        role: user.role.name,
        permissions: [],
      },
      token,
    });
  } catch (err) {
    return serverError(res, err);
  }
}
