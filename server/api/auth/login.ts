import type { VercelRequest, VercelResponse } from '@vercel/node';
import { prisma } from '../_lib/prisma.js';
import {
  verifyPassword,
  signToken,
  setAuthCookie,
  logAdminActivity,
  isAdminRole,
} from '../_lib/auth.js';
import {
  ok,
  badRequest,
  unauthorized,
  methodNotAllowed,
  serverError,
  sendJson,
  checkRateLimit,
} from '../_lib/http.js';
import { loginSchema } from '../_lib/validation.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST']);
  if (!checkRateLimit(req, 'auth-login', 20, 60_000)) {
    return badRequest(res, 'Too many login attempts. Please wait a minute.');
  }

  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return badRequest(res, 'Invalid login credentials format', parsed.error.flatten());
    }

    const { email, password } = parsed.data;
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
      include: {
        role: {
          include: { permissions: { include: { permission: true } } },
        },
      },
    });

    if (!user || !user.isActive) {
      return unauthorized(res, 'Invalid email or password');
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      return unauthorized(res, 'Invalid email or password');
    }

    const token = signToken({
      userId: user.id,
      email: user.email,
      role: user.role.name,
      name: user.name,
    });

    setAuthCookie(res, token);

    if (isAdminRole(user.role.name)) {
      await logAdminActivity(req, user.id, 'ADMIN_LOGIN', 'USER', user.id, 'Admin signed in');
    }

    return ok(res, {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        phone: user.phone,
        preferredLang: user.preferredLang,
        role: user.role.name,
        permissions: user.role.permissions.map((rp) => rp.permission.key),
      },
      token,
    });
  } catch (err) {
    if (err instanceof Error && err.message.includes('JWT_SECRET')) {
      return sendJson(res, 500, { error: err.message });
    }
    return serverError(res, err);
  }
}
