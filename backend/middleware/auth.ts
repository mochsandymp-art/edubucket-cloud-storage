import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import type { AuthTokenPayload, SafeUser } from '../types.ts';

const EPHEMERAL_SECRET = crypto.randomBytes(32).toString('hex');

function getSigningSecret(): string {
  return process.env.SESSION_SECRET || EPHEMERAL_SECRET;
}

const TOKEN_TTL_MS = 12 * 60 * 60 * 1000;

export interface AuthenticatedRequest extends Request {
  user?: SafeUser;
}

export function signAuthToken(user: SafeUser): string {
  const payload: AuthTokenPayload = {
    userId: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', getSigningSecret())
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${signature}`;
}

export function verifyAuthToken(token: string): AuthTokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [encodedPayload, providedSignature] = parts;
  if (!encodedPayload || !providedSignature) return null;

  const expectedSignature = crypto
    .createHmac('sha256', getSigningSecret())
    .update(encodedPayload)
    .digest('base64url');

  const providedBuf = Buffer.from(providedSignature, 'utf-8');
  const expectedBuf = Buffer.from(expectedSignature, 'utf-8');
  if (providedBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(providedBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encodedPayload, 'base64url').toString('utf-8'),
    ) as AuthTokenPayload;
    if (!parsed.exp || Date.now() > parsed.exp) {
      return null;
    }
    if (parsed.role !== 'admin' && parsed.role !== 'user') {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      error: 'Autentikasi diperlukan. Silakan masuk terlebih dahulu.',
    });
    return;
  }

  const token = authHeader.slice(7).trim();
  const payload = verifyAuthToken(token);
  if (!payload) {
    res.status(401).json({
      error: 'Sesi tidak valid atau telah kedaluwarsa. Silakan masuk kembali.',
    });
    return;
  }

  req.user = {
    id: payload.userId,
    email: payload.email,
    name: payload.name,
    role: payload.role,
  };
  next();
}

export function requireAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): void {
  if (!req.user) {
    res.status(401).json({ error: 'Autentikasi diperlukan.' });
    return;
  }
  if (req.user.role !== 'admin') {
    res.status(403).json({
      error: 'Akses ditolak. Fitur ini hanya tersedia untuk peran Admin.',
    });
    return;
  }
  next();
}
