import crypto from 'crypto';
import { Request, Response } from 'express';

export const SESSION_COOKIE_NAME = 'styleai_session';

export function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const cookies: Record<string, string> = {};
  if (!cookieHeader) return cookies;

  const pairs = cookieHeader.split(';');
  for (const pair of pairs) {
    const eqIndex = pair.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = pair.slice(0, eqIndex).trim();
    const rawVal = pair.slice(eqIndex + 1).trim();
    if (!key) continue;
    try {
      cookies[key] = decodeURIComponent(rawVal);
    } catch {
      cookies[key] = rawVal;
    }
  }
  return cookies;
}

export function getSessionTokenFromRequest(req: Request): string {
  const cookies = parseCookies(req.headers.cookie);
  return cookies[SESSION_COOKIE_NAME] || '';
}

export function isHttpsRequest(req: Request): boolean {
  if (process.env.COOKIE_SECURE === 'true') return true;
  if (process.env.COOKIE_SECURE === 'false') return false;

  const forwardedProto = String(req.headers['x-forwarded-proto'] || '')
    .split(',')[0]
    .trim()
    .toLowerCase();

  if (req.secure || forwardedProto === 'https') return true;

  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').toLowerCase();
  const isLocalHost =
    host.startsWith('localhost') ||
    host.startsWith('127.0.0.1') ||
    host.startsWith('[::1]');

  if (process.env.NODE_ENV === 'production' && !isLocalHost) {
    return true;
  }

  return false;
}

function buildCookieString(
  name: string,
  value: string,
  options: { maxAgeSeconds: number; secure: boolean }
): string {
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${Math.max(0, Math.floor(options.maxAgeSeconds))}`,
  ];

  if (options.secure) {
    // SameSite=None + Secure + Partitioned ensures cookies work reliably inside HTTPS iframes (e.g. AI Studio preview)
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }

  return parts.join('; ');
}

export function setSessionCookie(
  req: Request,
  res: Response,
  rawToken: string,
  maxAgeMs: number
): void {
  const secure = isHttpsRequest(req);
  const cookieHeader = buildCookieString(SESSION_COOKIE_NAME, rawToken, {
    maxAgeSeconds: Math.floor(maxAgeMs / 1000),
    secure,
  });
  res.append('Set-Cookie', cookieHeader);
}

export function clearSessionCookie(req: Request, res: Response): void {
  const secure = isHttpsRequest(req);
  const cookieHeader = buildCookieString(SESSION_COOKIE_NAME, '', {
    maxAgeSeconds: 0,
    secure,
  });
  res.append('Set-Cookie', cookieHeader);
}

function parseConfiguredOrigins(): Set<string> {
  const allowed = new Set<string>();
  const addOrigin = (raw: string | undefined) => {
    if (!raw) return;
    const trimmed = raw.trim();
    if (!trimmed || trimmed.startsWith('MY_')) return;
    try {
      allowed.add(new URL(trimmed).origin.toLowerCase());
    } catch {
      // Ignore invalid URL strings
    }
  };

  addOrigin(process.env.APP_URL);
  if (process.env.ALLOWED_ORIGINS) {
    for (const part of process.env.ALLOWED_ORIGINS.split(',')) {
      addOrigin(part);
    }
  }
  return allowed;
}

export function isOriginAllowed(req: Request, originHeader: string | undefined): boolean {
  if (!originHeader) return true;

  let parsedOrigin: URL;
  try {
    parsedOrigin = new URL(originHeader);
  } catch {
    return false;
  }

  const normalizedOrigin = parsedOrigin.origin.toLowerCase();
  const requestHost = String(req.headers['x-forwarded-host'] || req.headers.host || '')
    .split(',')[0]
    .trim()
    .toLowerCase();

  if (requestHost && parsedOrigin.host.toLowerCase() === requestHost) {
    return true;
  }

  const configured = parseConfiguredOrigins();
  if (configured.has(normalizedOrigin)) {
    return true;
  }

  if (
    process.env.NODE_ENV !== 'production' &&
    (parsedOrigin.hostname === 'localhost' || parsedOrigin.hostname === '127.0.0.1')
  ) {
    return true;
  }

  return false;
}

export function verifyCsrfToken(expectedToken: string, providedToken: string | undefined): boolean {
  if (!expectedToken || !providedToken || typeof providedToken !== 'string') {
    return false;
  }
  const expectedBuf = Buffer.from(expectedToken, 'utf-8');
  const providedBuf = Buffer.from(providedToken.trim(), 'utf-8');
  if (expectedBuf.length !== providedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedBuf, providedBuf);
}

export function getPublicAppBaseUrl(req: Request): string {
  const envUrl = process.env.APP_URL?.trim();
  if (envUrl && !envUrl.startsWith('MY_')) {
    try {
      return new URL(envUrl).origin;
    } catch {
      // Fall back to request host
    }
  }
  const proto = isHttpsRequest(req) ? 'https' : 'http';
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || 'localhost:3000')
    .split(',')[0]
    .trim();
  return `${proto}://${host}`;
}

export function sanitizeErrorForLog(error: unknown): string {
  const raw =
    typeof error === 'string'
      ? error
      : error instanceof Error
      ? `${error.name}: ${error.message}`
      : typeof error === 'object' && error !== null
      ? JSON.stringify({
          name: (error as any).name,
          code: (error as any).code,
          status: (error as any).status,
          message: (error as any).message,
        })
      : String(error);

  return raw
    .replace(/AIza[0-9A-Za-z_-]{20,}/g, '[REDACTED_API_KEY]')
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [REDACTED]')
    .replace(/styleai_session=[^;\s]+/gi, 'styleai_session=[REDACTED]')
    .replace(/resetToken=[^&\s"']+/gi, 'resetToken=[REDACTED]')
    .replace(/\b[0-9a-f]{64}\b/gi, '[REDACTED_TOKEN]')
    .slice(0, 500);
}

export function verifyImageMagicBytes(buffer: Buffer, mimeType: string): boolean {
  if (!buffer || buffer.length < 12) return false;

  if (mimeType === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }

  if (mimeType === 'image/png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    );
  }

  if (mimeType === 'image/webp') {
    return (
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }

  return false;
}
