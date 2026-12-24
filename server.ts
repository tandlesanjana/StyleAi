import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import rateLimit from 'express-rate-limit';
import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';
import {
  ActiveSession,
  cleanupExpiredRecords,
  closeDatabase,
  consumePasswordResetTokenAndUpdatePassword,
  createPasswordResetToken,
  createSession,
  createUser,
  deletePasswordResetTokenByHash,
  findUserByEmail,
  findUserById,
  getSessionByToken,
  getUserData,
  invalidateSession,
  saveUserData,
  upgradeUserPasswordHash,
  verifyPassword,
} from './server/authStore';
import { getEmailProviderStatus, sendPasswordResetEmail } from './server/emailService';
import {
  clearSessionCookie,
  getPublicAppBaseUrl,
  getSessionTokenFromRequest,
  isHttpsRequest,
  isOriginAllowed,
  sanitizeErrorForLog,
  setSessionCookie,
  verifyCsrfToken,
  verifyImageMagicBytes,
} from './server/security';

dotenv.config();

interface AuthenticatedRequest extends Request {
  authSession?: ActiveSession;
}

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.disable('x-powered-by');
app.set('trust proxy', 1);

// Periodic cleanup of expired sessions & reset tokens
const cleanupTimer = setInterval(() => {
  try {
    cleanupExpiredRecords();
  } catch (err) {
    console.error('Session cleanup error:', sanitizeErrorForLog(err));
  }
}, 30 * 60 * 1000);
cleanupTimer.unref();

// Security Headers Middleware (omits X-Frame-Options so iframe preview embeds cleanly)
app.use((req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  if (isHttpsRequest(req)) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  if (req.path.startsWith('/api/auth/') || req.path.startsWith('/api/user/')) {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Pragma', 'no-cache');
  }
  next();
});

// Strict Origin-Checked CORS Middleware (never uses wildcard '*' with credentials)
app.use('/api', (req: Request, res: Response, next: NextFunction) => {
  const origin = req.headers.origin;
  res.setHeader('Vary', 'Origin');

  if (origin) {
    if (!isOriginAllowed(req, origin)) {
      return res.status(403).json({
        success: false,
        code: 'CORS_ORIGIN_DENIED',
        error: 'Cross-origin request denied.',
      });
    }
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,X-CSRF-Token,X-Requested-With');
  }

  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }

  return next();
});

// Increase payload size for base64 image uploads (up to 10 MB decoded) and return clean JSON on payload errors
app.use(express.json({ limit: '16mb' }));
app.use((err: any, _req: Request, res: Response, next: NextFunction) => {
  if (err && (err.type === 'entity.too.large' || err.status === 413)) {
    return res.status(413).json({
      success: false,
      code: 'PAYLOAD_TOO_LARGE',
      retryable: false,
      error: 'The uploaded image is too large to process. Please choose a smaller photo (under 10 MB).',
    });
  }
  if (err instanceof SyntaxError && 'body' in err) {
    return res.status(400).json({
      success: false,
      code: 'INVALID_JSON',
      retryable: false,
      error: 'Invalid JSON request payload.',
    });
  }
  return next(err);
});

// Consistent Rate Limiter Factory
function parsePositiveInt(envVal: string | undefined, fallback: number): number {
  const parsed = Number(envVal);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

function createApiRateLimiter(options: {
  windowMs: number;
  limit: number;
  message: string;
  keyByUser?: boolean;
}) {
  return rateLimit({
    windowMs: options.windowMs,
    limit: options.limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    keyGenerator: (req: Request) => {
      if (options.keyByUser) {
        const authReq = req as AuthenticatedRequest;
        if (authReq.authSession?.userId) {
          return `usr:${authReq.authSession.userId}`;
        }
      }
      return `ip:${req.ip || req.socket.remoteAddress || 'unknown'}`;
    },
    handler: (_req: Request, res: Response) => {
      const retryAfterSeconds = Math.ceil(options.windowMs / 1000);
      res.setHeader('Retry-After', String(retryAfterSeconds));
      return res.status(429).json({
        success: false,
        code: 'RATE_LIMIT_EXCEEDED',
        retryable: true,
        retryAfterSeconds,
        error: options.message,
      });
    },
  });
}

const loginRateLimiter = createApiRateLimiter({
  windowMs: 15 * 60 * 1000,
  limit: parsePositiveInt(process.env.RATE_LIMIT_LOGIN_MAX, 10),
  message: 'Too many sign-in attempts. Please wait a few minutes before trying again.',
});

const registerRateLimiter = createApiRateLimiter({
  windowMs: 15 * 60 * 1000,
  limit: parsePositiveInt(process.env.RATE_LIMIT_REGISTER_MAX, 5),
  message: 'Too many registration attempts from this network. Please try again later.',
});

const forgotPasswordRateLimiter = createApiRateLimiter({
  windowMs: 15 * 60 * 1000,
  limit: parsePositiveInt(
    process.env.RATE_LIMIT_FORGOT_PASSWORD_MAX ?? process.env.RATE_LIMIT_PASSWORD_RESET_MAX,
    3
  ),
  message: 'Too many password reset requests. Please wait 15 minutes before trying again.',
});

const resetPasswordRateLimiter = createApiRateLimiter({
  windowMs: 15 * 60 * 1000,
  limit: parsePositiveInt(process.env.RATE_LIMIT_RESET_PASSWORD_MAX, 5),
  message: 'Too many password reset attempts. Please wait 15 minutes before trying again.',
});

const aiRateLimiter = createApiRateLimiter({
  windowMs: 10 * 60 * 1000,
  limit: parsePositiveInt(process.env.RATE_LIMIT_AI_MAX, 20),
  message: 'You have reached the temporary AI styling request limit. Please wait a few minutes and try again.',
  keyByUser: true,
});

const userDataRateLimiter = createApiRateLimiter({
  windowMs: 15 * 60 * 1000,
  limit: parsePositiveInt(process.env.RATE_LIMIT_USER_DATA_MAX, 120),
  message: 'Too many account sync requests. Please wait a moment and try again.',
  keyByUser: true,
});

// Origin + CSRF Enforcement Middleware
function requireSameOrigin(req: Request, res: Response, next: NextFunction) {
  const origin = req.headers.origin;
  if (origin && !isOriginAllowed(req, origin)) {
    return res.status(403).json({
      success: false,
      code: 'CSRF_ORIGIN_MISMATCH',
      error: 'Request origin is not permitted.',
    });
  }
  return next();
}

function requireAuth(req: Request, res: Response, next: NextFunction) {
  const rawToken = getSessionTokenFromRequest(req);
  const session = getSessionByToken(rawToken);

  if (!session) {
    return res.status(401).json({
      success: false,
      code: 'UNAUTHORIZED',
      retryable: false,
      error: 'Authentication required. Please sign in or register to use StyleAI features.',
    });
  }

  // Enforce Origin + Synchronizer CSRF token on all state-changing authenticated requests
  const method = req.method.toUpperCase();
  if (method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS') {
    const origin = req.headers.origin;
    if (origin && !isOriginAllowed(req, origin)) {
      return res.status(403).json({
        success: false,
        code: 'CSRF_ORIGIN_MISMATCH',
        error: 'Request origin is not permitted.',
      });
    }

    const csrfHeader = req.headers['x-csrf-token'];
    const providedCsrf = Array.isArray(csrfHeader) ? csrfHeader[0] : csrfHeader;
    if (!verifyCsrfToken(session.csrfToken, providedCsrf)) {
      return res.status(403).json({
        success: false,
        code: 'CSRF_INVALID',
        error: 'Invalid or missing security token. Please refresh the page and try again.',
      });
    }
  }

  (req as AuthenticatedRequest).authSession = session;
  return next();
}

// Shared Gemini Client Helper (API key stays strictly server-side)
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    console.warn('GEMINI_API_KEY is missing or using default placeholder.');
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      // Keep one SDK attempt per model. The app-level fallback below handles model
      // switching; the SDK's default retries can otherwise add long backoff delays.
      timeout: 45_000,
      retryOptions: { attempts: 1 },
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// Health Check
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ==========================================
// AUTHENTICATION ENDPOINTS (HttpOnly Cookie + Persistent SQLite Sessions)
// ==========================================

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 128;

// Register
app.post('/api/auth/register', registerRateLimiter, requireSameOrigin, async (req: Request, res: Response) => {
  try {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const confirmPassword = typeof req.body?.confirmPassword === 'string' ? req.body.confirmPassword : '';
    const termsAccepted = req.body?.termsAccepted;

    if (!name || name.length > 100) {
      return res.status(400).json({ success: false, error: 'Please enter a valid full name (up to 100 characters).' });
    }

    if (!email || email.length > 254 || !EMAIL_REGEX.test(email)) {
      return res.status(400).json({ success: false, error: 'Please enter a valid email address.' });
    }

    if (!password || password.length < MIN_PASSWORD_LENGTH || password.length > MAX_PASSWORD_LENGTH) {
      return res.status(400).json({
        success: false,
        error: `Password must be between ${MIN_PASSWORD_LENGTH} and ${MAX_PASSWORD_LENGTH} characters long.`,
      });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({ success: false, error: 'Passwords do not match.' });
    }

    if (termsAccepted !== true) {
      return res.status(400).json({ success: false, error: 'You must accept the Terms & Privacy Policy to sign up.' });
    }

    const existing = findUserByEmail(email);
    if (existing) {
      return res.status(409).json({ success: false, error: 'An account with this email address already exists.' });
    }

    const newUser = await createUser(name, email, password);
    const session = createSession(newUser.id, true);
    setSessionCookie(req, res, session.rawToken, session.maxAgeMs);

    return res.status(201).json({
      success: true,
      csrfToken: session.csrfToken,
      user: {
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        createdAt: newUser.createdAt,
      },
    });
  } catch (error: unknown) {
    console.error('Registration error:', sanitizeErrorForLog(error));
    return res.status(500).json({ success: false, error: 'Something went wrong. Please try again.' });
  }
});

// Login (supports Argon2id + transparent migration of legacy PBKDF2 accounts)
app.post('/api/auth/login', loginRateLimiter, requireSameOrigin, async (req: Request, res: Response) => {
  try {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const rememberMe = typeof req.body?.rememberMe === 'boolean' ? req.body.rememberMe : true;

    if (!email || email.length > 254 || !EMAIL_REGEX.test(email)) {
      return res.status(400).json({ success: false, error: 'Please enter a valid email address.' });
    }

    if (!password || password.length > MAX_PASSWORD_LENGTH) {
      return res.status(400).json({ success: false, error: 'Please enter your password.' });
    }

    const user = findUserByEmail(email);
    if (!user) {
      return res.status(401).json({ success: false, error: 'Incorrect email or password.' });
    }

    const { valid, needsRehash } = await verifyPassword(password, user);
    if (!valid) {
      return res.status(401).json({ success: false, error: 'Incorrect email or password.' });
    }

    // Transparently upgrade legacy PBKDF2-SHA512 hashes (or older Argon2 params) to modern Argon2id
    if (needsRehash) {
      try {
        await upgradeUserPasswordHash(user.id, password);
      } catch (upgradeErr) {
        console.warn('Non-blocking password rehash warning:', sanitizeErrorForLog(upgradeErr));
      }
    }

    const session = createSession(user.id, rememberMe);
    setSessionCookie(req, res, session.rawToken, session.maxAgeMs);

    return res.json({
      success: true,
      csrfToken: session.csrfToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        createdAt: user.createdAt,
      },
    });
  } catch (error: unknown) {
    console.error('Login error:', sanitizeErrorForLog(error));
    return res.status(500).json({ success: false, error: 'Something went wrong. Please try again.' });
  }
});

// Get Current Logged In User (Restores session from HttpOnly cookie + issues in-memory CSRF token)
app.get('/api/auth/me', (req: Request, res: Response) => {
  try {
    const rawToken = getSessionTokenFromRequest(req);
    const session = getSessionByToken(rawToken);

    if (!session) {
      return res.status(401).json({ success: false, error: 'Unauthorized or session expired' });
    }

    const user = findUserById(session.userId);
    if (!user) {
      invalidateSession(rawToken);
      clearSessionCookie(req, res);
      return res.status(401).json({ success: false, error: 'User not found' });
    }

    return res.json({
      success: true,
      csrfToken: session.csrfToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        createdAt: user.createdAt,
      },
    });
  } catch (error: unknown) {
    console.error('Session verification error:', sanitizeErrorForLog(error));
    return res.status(500).json({ success: false, error: 'Failed to verify session' });
  }
});

// Logout (Invalidates ONLY the current session in SQLite and clears HttpOnly cookie)
app.post('/api/auth/logout', requireSameOrigin, (req: Request, res: Response) => {
  try {
    const rawToken = getSessionTokenFromRequest(req);
    if (rawToken) {
      const session = getSessionByToken(rawToken);
      if (session) {
        const csrfHeader = req.headers['x-csrf-token'];
        const providedCsrf = Array.isArray(csrfHeader) ? csrfHeader[0] : csrfHeader;
        if (!verifyCsrfToken(session.csrfToken, providedCsrf)) {
          return res.status(403).json({
            success: false,
            code: 'CSRF_INVALID',
            error: 'Invalid or missing security token.',
          });
        }
        invalidateSession(rawToken);
      }
    }
    clearSessionCookie(req, res);
    return res.json({ success: true, message: 'Logged out successfully' });
  } catch (error: unknown) {
    console.error('Logout error:', sanitizeErrorForLog(error));
    return res.status(500).json({ success: false, error: 'Logout failed' });
  }
});

// Forgot Password (Configurable SMTP / Resend delivery; never enumerates users; never logs or returns reset tokens)
app.post(
  '/api/auth/forgot-password',
  forgotPasswordRateLimiter,
  requireSameOrigin,
  async (req: Request, res: Response) => {
    try {
      const email = typeof req.body?.email === 'string' ? req.body.email.trim() : '';
      if (!email || email.length > 254 || !EMAIL_REGEX.test(email)) {
        return res.status(400).json({ success: false, error: 'Please enter a valid email address.' });
      }

      const emailStatus = getEmailProviderStatus();
      if (!emailStatus.configured) {
        return res.status(503).json({
          success: false,
          emailConfigured: false,
          code: 'EMAIL_NOT_CONFIGURED',
          error:
            'Password reset email delivery is not configured yet. Please configure SMTP or Resend credentials in server environment variables.',
        });
      }

      const user = findUserByEmail(email);
      if (user) {
        const resetTtlMinutes = 30;
        const { rawToken, tokenHash } = createPasswordResetToken(
          user.id,
          resetTtlMinutes * 60 * 1000
        );
        const appBaseUrl = getPublicAppBaseUrl(req);
        const resetUrl = `${appBaseUrl}/?resetToken=${encodeURIComponent(rawToken)}`;

        try {
          await sendPasswordResetEmail({
            to: user.email,
            name: user.name,
            resetUrl,
            expiresMinutes: resetTtlMinutes,
          });
        } catch (deliveryErr) {
          // Roll back stored token hash so failed deliveries leave no dangling token and never report success
          deletePasswordResetTokenByHash(tokenHash);
          console.error('Password reset email delivery failed:', sanitizeErrorForLog(deliveryErr));
          return res.status(502).json({
            success: false,
            emailConfigured: true,
            code: 'EMAIL_DELIVERY_FAILED',
            error:
              'We could not deliver the password reset email right now. Please try again shortly or check email provider settings.',
          });
        }
      }

      // Identical neutral response regardless of whether the email exists (prevents account enumeration)
      return res.json({
        success: true,
        emailConfigured: true,
        message: 'If an account exists with this email, password reset instructions have been sent.',
      });
    } catch (error: unknown) {
      console.error('Forgot password error:', sanitizeErrorForLog(error));
      return res.status(500).json({ success: false, error: 'Something went wrong. Please try again.' });
    }
  }
);

// Reset Password (Single-use, time-limited hashed token verification; revokes all existing sessions)
app.post(
  '/api/auth/reset-password',
  resetPasswordRateLimiter,
  requireSameOrigin,
  async (req: Request, res: Response) => {
    try {
      const token = typeof req.body?.token === 'string' ? req.body.token.trim() : '';
      const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

      if (!token || token.length < 32 || token.length > 256) {
        return res.status(400).json({
          success: false,
          error: 'Invalid or missing password reset token.',
        });
      }

      if (
        !newPassword ||
        newPassword.length < MIN_PASSWORD_LENGTH ||
        newPassword.length > MAX_PASSWORD_LENGTH
      ) {
        return res.status(400).json({
          success: false,
          error: `New password must be between ${MIN_PASSWORD_LENGTH} and ${MAX_PASSWORD_LENGTH} characters long.`,
        });
      }

      const result = await consumePasswordResetTokenAndUpdatePassword(token, newPassword);
      if (!result.ok) {
        return res.status(400).json({
          success: false,
          error: 'Reset token has expired, was already used, or is invalid.',
        });
      }

      clearSessionCookie(req, res);
      return res.json({
        success: true,
        message: 'Your password has been reset successfully. Please sign in with your new password.',
      });
    } catch (error: unknown) {
      console.error('Reset password error:', sanitizeErrorForLog(error));
      return res.status(500).json({
        success: false,
        error: 'Failed to reset password. Please try again.',
      });
    }
  }
);

// ==========================================
// USER-SPECIFIC DATA ENDPOINTS (Strictly Isolated by Verified Session)
// ==========================================

// Get User Data (profile, wardrobe, saved looks, history)
app.get('/api/user/data', requireAuth, userDataRateLimiter, (req: Request, res: Response) => {
  try {
    const userId = (req as AuthenticatedRequest).authSession!.userId;
    const data = getUserData(userId);
    return res.json({ success: true, ...data });
  } catch (error: unknown) {
    console.error('Load user data error:', sanitizeErrorForLog(error));
    return res.status(500).json({ success: false, error: 'Failed to load user data' });
  }
});

// Save User Data
app.post('/api/user/data', requireAuth, userDataRateLimiter, (req: Request, res: Response) => {
  try {
    const userId = (req as AuthenticatedRequest).authSession!.userId;
    const { profile, wardrobe, savedLooks, historyLooks } = req.body || {};

    if (profile !== undefined && (profile === null || typeof profile !== 'object' || Array.isArray(profile))) {
      return res.status(400).json({ success: false, error: 'Invalid profile payload.' });
    }
    if (wardrobe !== undefined && (!Array.isArray(wardrobe) || wardrobe.length > 500)) {
      return res.status(400).json({ success: false, error: 'Invalid wardrobe payload.' });
    }
    if (savedLooks !== undefined && (!Array.isArray(savedLooks) || savedLooks.length > 500)) {
      return res.status(400).json({ success: false, error: 'Invalid saved looks payload.' });
    }
    if (historyLooks !== undefined && (!Array.isArray(historyLooks) || historyLooks.length > 100)) {
      return res.status(400).json({ success: false, error: 'Invalid history payload.' });
    }

    saveUserData(userId, { profile, wardrobe, savedLooks, historyLooks });
    return res.json({ success: true, message: 'User data updated successfully' });
  } catch (error: unknown) {
    console.error('Save user data error:', sanitizeErrorForLog(error));
    return res.status(500).json({ success: false, error: 'Failed to save user data' });
  }
});

// Active official Gemini models in priority order (fast multimodal primary + lightweight fallback)
const CANDIDATE_MODELS = [
  // Prefer the low-latency model for interactive chat and outfit generation.
  'gemini-3.5-flash-lite',
  // Keep Hydrogen as a fallback for requests the lightweight model cannot complete.
  'gemini-4-hydrogen',
] as const;

const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_DECODED_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB decoded image cap

type ValidatedImageResult =
  | { ok: true; data: string; mimeType: string }
  | { ok: false; status: number; code: string; error: string };

function parseAndValidateBase64Image(
  imageBase64: unknown,
  mimeTypeInput: unknown
): ValidatedImageResult {
  if (typeof imageBase64 !== 'string' || !imageBase64.trim()) {
    return {
      ok: false,
      status: 400,
      code: 'MISSING_IMAGE',
      error: 'Please upload a valid image before running visual analysis.',
    };
  }

  let rawData = imageBase64.trim();
  let detectedMime = typeof mimeTypeInput === 'string' ? mimeTypeInput.trim().toLowerCase() : '';

  const dataUrlMatch = rawData.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,([\s\S]+)$/);
  if (dataUrlMatch) {
    detectedMime = dataUrlMatch[1].toLowerCase();
    rawData = dataUrlMatch[2];
  } else if (rawData.startsWith('data:')) {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_IMAGE_FORMAT',
      error: 'Unsupported image format. Please upload a JPG, PNG, or WEBP photo.',
    };
  }

  if (detectedMime === 'image/jpg') {
    detectedMime = 'image/jpeg';
  }
  if (!detectedMime) {
    detectedMime = 'image/jpeg';
  }

  if (!ALLOWED_IMAGE_MIMES.has(detectedMime)) {
    return {
      ok: false,
      status: 400,
      code: 'UNSUPPORTED_IMAGE_TYPE',
      error: 'Unsupported image format. Please upload a JPG, PNG, or WEBP photo.',
    };
  }

  const cleanedBase64 = rawData.replace(/\s+/g, '');
  if (!cleanedBase64 || cleanedBase64.length % 4 === 1 || !/^[A-Za-z0-9+/]+={0,2}$/.test(cleanedBase64)) {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_IMAGE_DATA',
      error: 'The uploaded image data appears corrupted. Please re-upload your photo and try again.',
    };
  }

  const decodedBuffer = Buffer.from(cleanedBase64, 'base64');
  if (decodedBuffer.length <= 0) {
    return {
      ok: false,
      status: 400,
      code: 'EMPTY_IMAGE',
      error: 'The uploaded image is empty. Please choose another photo.',
    };
  }

  if (decodedBuffer.length > MAX_DECODED_IMAGE_BYTES) {
    return {
      ok: false,
      status: 413,
      code: 'IMAGE_TOO_LARGE',
      error: 'The uploaded image exceeds the 10 MB limit. Please try a smaller or compressed photo.',
    };
  }

  if (!verifyImageMagicBytes(decodedBuffer, detectedMime)) {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_IMAGE_SIGNATURE',
      error: 'The uploaded file does not match a valid JPG, PNG, or WEBP image.',
    };
  }

  return { ok: true, data: cleanedBase64, mimeType: detectedMime };
}

function classifyGeminiError(error: unknown): {
  status: number;
  code: string;
  retryable: boolean;
  message: string;
} {
  const errStr =
    typeof error === 'string'
      ? error
      : error instanceof Error
      ? error.message
      : typeof error === 'object' && error !== null
      ? JSON.stringify(error)
      : String(error);
  const lower = errStr.toLowerCase();

  console.error('Server Gemini API Error Details:', sanitizeErrorForLog(error));

  if (
    errStr.includes('API_KEY_INVALID') ||
    errStr.includes('PERMISSION_DENIED') ||
    errStr.includes('403') ||
    lower.includes('api key not valid')
  ) {
    return {
      status: 503,
      code: 'AI_AUTH_ERROR',
      retryable: false,
      message: 'StyleAI could not authenticate with the AI service. Please verify GEMINI_API_KEY in Settings > Secrets.',
    };
  }

  if (
    lower.includes('timeout') ||
    lower.includes('timed out') ||
    lower.includes('deadline exceeded')
  ) {
    return {
      status: 504,
      code: 'AI_TIMEOUT',
      retryable: true,
      message: 'The AI styling request took too long. Please try again; your previous results are preserved.',
    };
  }

  if (
    errStr.includes('429') ||
    errStr.includes('RESOURCE_EXHAUSTED') ||
    lower.includes('quota') ||
    lower.includes('rate limit') ||
    lower.includes('rate_limit') ||
    errStr.includes('quotaExceeded')
  ) {
    return {
      status: 429,
      code: 'RATE_LIMITED',
      retryable: true,
      message: 'StyleAI has temporarily reached its AI usage limit. Please wait a moment and retry.',
    };
  }

  if (
    errStr.includes('503') ||
    errStr.includes('UNAVAILABLE') ||
    lower.includes('high demand') ||
    lower.includes('unavailable') ||
    lower.includes('overloaded')
  ) {
    return {
      status: 503,
      code: 'AI_UNAVAILABLE',
      retryable: true,
      message: 'The AI styling service is temporarily experiencing high demand. Your preferences and previous results are preserved—please retry shortly.',
    };
  }

  if (errStr.includes('404') || errStr.includes('NOT_FOUND')) {
    return {
      status: 502,
      code: 'MODEL_UNAVAILABLE',
      retryable: false,
      message: 'The configured AI styling model is currently unavailable. Please try again later.',
    };
  }

  if (errStr.includes('INVALID_AI_RESPONSE') || error instanceof SyntaxError) {
    return {
      status: 502,
      code: 'INVALID_AI_RESPONSE',
      retryable: true,
      message: 'The AI returned an incomplete styling response. Please retry.',
    };
  }

  return {
    status: 502,
    code: 'AI_GENERATION_FAILED',
    retryable: true,
    message: 'StyleAI could not complete your request right now. Please try again.',
  };
}

function sendGeminiError(res: Response, error: unknown) {
  const classified = classifyGeminiError(error);
  return res.status(classified.status).json({
    success: false,
    source: 'error',
    code: classified.code,
    retryable: classified.retryable,
    error: classified.message,
  });
}

async function generateWithFallback(
  ai: GoogleGenAI,
  params: {
    contents: any;
    config?: any;
  }
): Promise<{ text: string; model: string }> {
  let lastError: unknown = null;

  for (const model of CANDIDATE_MODELS) {
    try {
      const modelConfig =
        model === 'gemini-4-hydrogen'
          ? {
              ...params.config,
              // Hydrogen defaults to deeper reasoning; LOW is more responsive
              // for this interactive styling use case.
              thinkingConfig: {
                ...(params.config?.thinkingConfig || {}),
                thinkingLevel: 'LOW',
              },
            }
          : params.config;

      const response = await ai.models.generateContent({
        model,
        contents: params.contents,
        config: modelConfig,
      });

      const text = response?.text?.trim();
      if (text) {
        return { text, model };
      }
      lastError = new Error('INVALID_AI_RESPONSE: Empty text returned by Gemini model.');
    } catch (err: unknown) {
      lastError = err;
      const errString =
        err instanceof Error
          ? err.message
          : typeof err === 'object' && err !== null
          ? JSON.stringify(err)
          : String(err);
      console.warn(`[Gemini] Model '${model}' failed; checking fallback:`, sanitizeErrorForLog(err));

      const isNonRetryableAuthError =
        errString.includes('API_KEY_INVALID') ||
        errString.includes('PERMISSION_DENIED') ||
        errString.includes('403');
      if (isNonRetryableAuthError) {
        throw err;
      }

      // Move directly to the next model. The SDK is configured for one attempt,
      // so a slow or rate-limited primary cannot trigger several hidden retries.
    }
  }

  throw lastError || new Error('All candidate Gemini models failed to generate content.');
}

// Endpoint 1: Generate Personalized Outfit Recommendation
app.post('/api/gemini/recommend-outfit', requireAuth, aiRateLimiter, async (req: Request, res: Response) => {
  try {
    const { preferences, wardrobeItems, userProfile, isVariation, previousTitle } = req.body || {};
    const selectedGender = typeof preferences?.gender === 'string' ? preferences.gender.slice(0, 50) : userProfile?.gender || "Women's";
    const selectedStylePreference = typeof preferences?.stylePreference === 'string' ? preferences.stylePreference.slice(0, 80) : 'Casual / Everyday';
    const ai = getGeminiClient();

    if (!ai) {
      return res.status(503).json({
        success: false,
        source: 'error',
        code: 'AI_NOT_CONFIGURED',
        retryable: false,
        error: 'StyleAI AI styling is not configured yet. Please set GEMINI_API_KEY in Settings > Secrets.',
      });
    }

    const wardrobeContext =
      wardrobeItems && wardrobeItems.length > 0
        ? `\nUser's available Wardrobe items to optionally integrate or draw inspiration from:\n` +
          wardrobeItems
            .map(
              (w: any) =>
                `- [${w.category}] ${w.name} (Color: ${w.color}, Notes: ${w.notes || 'None'})`
            )
            .join('\n')
        : '';

    const variationPromptNotice = isVariation
      ? `\nIMPORTANT VARIATION INSTRUCTION: The user wants a NOTICEABLY DIFFERENT outfit variation from their previous look ("${previousTitle || 'Previous look'}"). Preserve their criteria (occasion, gender, style preference, colors, weather, body type) but select distinctly different clothing pieces, silhouette, and layering combinations.`
      : '';

    const systemPrompt = `You are StyleAI, an elite fashion director and personal stylist.
Your task is to generate a complete, cohesive, highly stylish outfit recommendation tailored specifically to the user's current request AND saved personalization profile.

CRITICAL GENDER & STYLE PREFERENCE MANDATE:
You MUST generate an outfit recommendation that strictly and authentically honors BOTH the selected Gender (${selectedGender}) AND the selected Style Preference (${selectedStylePreference}).
- If Gender is "Women's" and Style Preference is "Traditional / Ethnic": Deliver authentic women's ethnic / traditional wear (e.g., Saree, Lehenga, Anarkali, Kurti & Palazzo, or ethnic fusion sets) with matching traditional jewelry and juttis/heels.
- If Gender is "Women's" and Style Preference is "Party / Glam": Deliver women's party/glamour wear (e.g., cocktail dress, sequin top, satin slip, party heels, statement clutch).
- If Gender is "Women's" and Style Preference is "Office / Business": Deliver women's professional business attire (e.g., tailored pantsuit, pencil skirt & blouse, tailored shift dress).
- If Gender is "Women's" and Style Preference is "Casual / Everyday": Deliver stylish casual women's daywear.
- If Gender is "Men's" and Style Preference is "Formal / Elegant": Deliver men's tailored formal wear (e.g., bespoke suit jacket, crisp dress shirt, tailored trousers, oxford/derby dress shoes, silk tie, luxury watch).
- If Gender is "Men's" and Style Preference is "College / Campus": Deliver men's modern campus/college wear (e.g., varsity jacket/overshirt, graphic/clean tee, relaxed chinos/cargo/denim, retro sneakers, canvas backpack).
- If Gender is "Men's" and Style Preference is "Traditional / Ethnic": Deliver authentic men's traditional / ethnic attire (e.g., Kurta Pajama, Nehru jacket, Sherwani, or Bandhgala with Kolhapuris/Mojaris).
- If Gender is "Men's" and Style Preference is "Office / Business": Deliver sharp men's office/business attire (e.g., tailored blazer, crisp button-down, pressed chinos/slacks, leather dress shoes).
- If Gender is "Unisex" and Style Preference is "Streetwear / Edgy": Deliver gender-neutral streetwear (e.g., oversized boxy hoodie, relaxed utility cargo pants, high-top chunky sneakers, crossbody sling bag, beanie).
- If Gender is "Unisex" and Style Preference is "Minimal / Chic": Deliver gender-neutral minimalist essentials (e.g., relaxed knit/linen crewneck, straight-leg pleated trousers, minimalist leather sneakers/loafers, sleek tote).
- For ANY combination, the Top, Bottom, Footwear, Outerwear (if any), Accessories, Colors, Overall styling, Hairstyle, Stylist explanation, Pro styling tips, and search queries MUST dynamically adapt to the exact combination of ${selectedGender} + ${selectedStylePreference}. Never output generic or mismatched pieces.

STRICT PERSONALIZATION & STYLING DIRECTIVES:
1. RESPECT EXPLICIT CURRENT USER SELECTIONS FIRST: If the user explicitly chose specific preferred colors in their current request (e.g., Black, Beige), treat those as priority core choices for primary clothing items. NEVER reject, replace, or ignore the user's manual color choices.
2. USE SAVED STYLE PROFILE: Incorporate saved silhouette, body type, preferred vibes, and height/fit details.
3. USE SAVED SKIN & PALETTE DATA FOR COLOR HARMONY: Use the user's analyzed skin tone, undertone, recommended jewelry metal, and color swatches (complementary, neutrals, accents) to select secondary pieces, layers, footwear, jewelry metals, and accessories that create visual color harmony around the user's chosen primary colors.
4. SPECIFIC OUTFIT-AWARE ACCESSORIES: You MUST recommend 2 to 4 specific, curated accessories (e.g. "Gold Chunky Hoop Earrings", "Structured Cognac Leather Crossbody", "Minimalist Gold Mesh Watch", "Tortoiseshell Cat-Eye Sunglasses", "Black Leather Belt with Gold Buckle"). NEVER output generic "Accessory" or empty strings. For every accessory include name, specificCategory (Earrings, Necklace, Watch, Handbag, Belt, Sunglasses, Bracelet, Rings, Scarf, or Outerwear), color, hex, material, description, and an actionable searchQuery for shopping.
5. DO NOT TREAT SKIN TONE RECOMMENDATIONS AS STRICT RULES: Skin palette suggestions complement user selections—they never restrict or override user choices.
6. STYLIST EXPLANATION: Naturally explain in the stylist explanation how the outfit combines the user's explicit current choices (${selectedGender} + ${selectedStylePreference}) with their saved personal color harmony and fit profile.

Ensure item colors include accurate hex color codes (e.g. #000000, #F5F5DC, #047857, #D4AF37).
Hairstyle recommendations (2-3 options) should be tailored to the outfit formality, occasion, and aesthetic.
Output must strictly match the specified JSON schema.`;

    const currentRequestStr = `CURRENT REQUEST SELECTIONS:
- Target Gender: ${selectedGender} (Women's | Men's | Unisex)
- Style Preference: ${selectedStylePreference} (Casual / Everyday | Formal / Elegant | Party / Glam | College / Campus | Office / Business | Traditional / Ethnic | Streetwear / Edgy | Date Night | Minimal / Chic | Sporty / Athleisure)
- Occasion / Category: ${preferences?.occasion || 'Flexible / General'}
- Season / Weather: ${preferences?.seasonWeather || 'Current season'}
- Manually Selected Preferred Colors: ${
      preferences?.preferredColors?.length ? preferences.preferredColors.join(', ') : 'None specified (Use AI Palette)'
    }
- Outfit Style Type: ${preferences?.outfitType || 'Complete Outfit'}
- Current Selected Body Fit: ${preferences?.bodyType || userProfile?.bodyType || 'Standard'}
- Additional Notes / Mood: ${preferences?.extraNotes || 'None'}`;

    const savedProfileStr = `SAVED PERSONALIZATION (STYLE PROFILE & SKIN PALETTE):
- User Name: ${userProfile?.name || 'Valued Client'}
- Saved Skin Tone: ${userProfile?.skinTone || 'Not analyzed yet'}
- Saved Skin Undertone: ${userProfile?.skinUndertone || 'Not analyzed yet'}
- Saved Jewelry Metal: ${userProfile?.recommendedJewelryMetal || 'Gold / Silver'}
- Recommended Complementary Colors: ${
      userProfile?.recommendedColors?.length
        ? userProfile.recommendedColors.map((c: any) => `${c.name} (${c.hex})`).join(', ')
        : 'None saved'
    }
- Recommended Neutral Colors: ${
      userProfile?.neutralColors?.length
        ? userProfile.neutralColors.map((c: any) => `${c.name} (${c.hex})`).join(', ')
        : 'None saved'
    }
- Recommended Accent Colors: ${
      userProfile?.accentColors?.length
        ? userProfile.accentColors.map((c: any) => `${c.name} (${c.hex})`).join(', ')
        : 'None saved'
    }
- Less Complementary Colors: ${
      userProfile?.lessComplementaryColors?.length
        ? userProfile.lessComplementaryColors.map((c: any) => c.name || c).join(', ')
        : 'None saved'
    }
- Saved Body Silhouette: ${userProfile?.bodyType || 'Not specified'}
- Saved Style Vibes: ${userProfile?.preferredStyles?.length ? userProfile.preferredStyles.join(', ') : 'Not specified'}
- Saved Height / Fit: ${userProfile?.heightFit || 'Not specified'}`;

    const userPrompt = `Generate a personalized fashion outfit based on these parameters:

${currentRequestStr}

${savedProfileStr}
${wardrobeContext}
${variationPromptNotice}

Please deliver a complete outfit including top, bottom, footwear, accessories, color palette, 2-3 tailored hairstyle recommendations, stylist explanation (referencing how the look harmonizes user choices with skin tone/undertone/profile), and 3 actionable pro styling tips.`;

    try {
      const { text: jsonText, model } = await generateWithFallback(ai, {
        contents: userPrompt,
        config: {
          systemInstruction: systemPrompt,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING, description: 'Catchy elevated name for the outfit look' },
              vibeTag: { type: Type.STRING, description: '2-3 word vibe tag e.g. "Parisian Minimalist"' },
              occasion: { type: Type.STRING, description: 'Target occasion' },
              top: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  category: { type: Type.STRING },
                  color: { type: Type.STRING },
                  hex: { type: Type.STRING },
                  description: { type: Type.STRING },
                  materialOrFit: { type: Type.STRING },
                },
                required: ['name', 'category', 'color', 'hex', 'description'],
              },
              bottom: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  category: { type: Type.STRING },
                  color: { type: Type.STRING },
                  hex: { type: Type.STRING },
                  description: { type: Type.STRING },
                  materialOrFit: { type: Type.STRING },
                },
                required: ['name', 'category', 'color', 'hex', 'description'],
              },
              footwear: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  category: { type: Type.STRING },
                  color: { type: Type.STRING },
                  hex: { type: Type.STRING },
                  description: { type: Type.STRING },
                  materialOrFit: { type: Type.STRING },
                },
                required: ['name', 'category', 'color', 'hex', 'description'],
              },
              accessories: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING, description: 'Specific accessory name, e.g. Gold Chunky Hoop Earrings, Structured Leather Handbag' },
                    category: { type: Type.STRING, description: 'accessory or outerwear' },
                    color: { type: Type.STRING },
                    hex: { type: Type.STRING },
                    description: { type: Type.STRING },
                    material: { type: Type.STRING, description: 'e.g. Brushed Gold, Italian Calfskin, Silk' },
                    specificCategory: { type: Type.STRING, description: 'e.g. Earrings, Necklace, Watch, Handbag, Belt, Sunglasses, Bracelet, Rings, Scarf' },
                    searchQuery: { type: Type.STRING, description: 'Search term for online shopping e.g. gold chunky hoop earrings' },
                  },
                  required: ['name', 'category', 'color', 'hex', 'description'],
                },
              },
              colorPalette: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    hex: { type: Type.STRING },
                  },
                  required: ['name', 'hex'],
                },
              },
              hairstyles: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    whyItWorks: { type: Type.STRING },
                    stylingTip: { type: Type.STRING },
                    maintenanceLevel: { type: Type.STRING, description: 'Easy, Moderate, or High' },
                  },
                  required: ['name', 'whyItWorks', 'stylingTip', 'maintenanceLevel'],
                },
              },
              stylistExplanation: { type: Type.STRING, description: 'Detailed explanation of why this look works' },
              proStylingTips: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '3 practical styling tricks',
              },
            },
            required: [
              'title',
              'vibeTag',
              'occasion',
              'top',
              'bottom',
              'footwear',
              'accessories',
              'colorPalette',
              'hairstyles',
              'stylistExplanation',
              'proStylingTips',
            ],
          },
        },
      });

      const outfitData = JSON.parse(jsonText || '{}');
      if (!outfitData?.title || !outfitData?.top?.name || !outfitData?.bottom?.name || !outfitData?.footwear?.name) {
        throw new Error('INVALID_AI_RESPONSE: Incomplete outfit fields returned.');
      }

      outfitData.id = 'outfit-' + Date.now();
      outfitData.createdAt = new Date().toISOString();
      outfitData.gender = selectedGender;
      outfitData.stylePreference = selectedStylePreference;
      outfitData.accessories = normalizeAccessories(outfitData.accessories, []);

      return res.json({ success: true, source: 'ai', model, outfit: outfitData });
    } catch (err: unknown) {
      console.error('Live outfit generation failed:', sanitizeErrorForLog(err));
      return sendGeminiError(res, err);
    }
  } catch (error: unknown) {
    console.error('Error generating outfit:', sanitizeErrorForLog(error));
    return sendGeminiError(res, error);
  }
});

// Endpoint 2: Image Styling Analysis
app.post('/api/gemini/style-uploaded-item', requireAuth, aiRateLimiter, async (req: Request, res: Response) => {
  try {
    const { imageBase64, mimeType, additionalNotes, genderPreference, stylePreference } = req.body || {};
    const selectedGender = typeof genderPreference === 'string' ? genderPreference.slice(0, 50) : "Women's";
    const selectedStyle = typeof stylePreference === 'string' ? stylePreference.slice(0, 80) : 'Casual / Everyday';

    const validatedImage = parseAndValidateBase64Image(imageBase64, mimeType);
    if ('error' in validatedImage) {
      return res.status(validatedImage.status).json({
        success: false,
        source: 'error',
        code: validatedImage.code,
        retryable: false,
        error: validatedImage.error,
      });
    }

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        success: false,
        source: 'error',
        code: 'AI_NOT_CONFIGURED',
        retryable: false,
        error: 'StyleAI photo styling is not configured yet. Please set GEMINI_API_KEY in Settings > Secrets.',
      });
    }

    const imagePart = {
      inlineData: {
        data: validatedImage.data,
        mimeType: validatedImage.mimeType,
      },
    };

    const textPart = {
      text: `Analyze this clothing item in the uploaded image.
Identify what item it is, its category, primary color, aesthetic vibe, and formality.
Then, generate 3 complete outfit styling ideas built around this exact piece tailored to target gender (${selectedGender}) and style preference (${selectedStyle}).
Gender: ${selectedGender}. Style preference: ${selectedStyle}. Additional notes: ${additionalNotes || 'None'}.`,
    };

    try {
      const { text: jsonText, model } = await generateWithFallback(ai, {
        contents: { parts: [imagePart, textPart] },
        config: {
          systemInstruction:
            'You are StyleAI, an expert visual stylist. Analyze the clothing photo and return structured styling advice in JSON format.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              itemAnalysis: {
                type: Type.OBJECT,
                properties: {
                  detectedItem: { type: Type.STRING },
                  category: { type: Type.STRING },
                  primaryColor: { type: Type.STRING },
                  styleVibe: { type: Type.STRING },
                  formality: { type: Type.STRING },
                },
                required: ['detectedItem', 'category', 'primaryColor', 'styleVibe', 'formality'],
              },
              outfitIdeas: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    lookName: { type: Type.STRING },
                    occasion: { type: Type.STRING },
                    pairingPieces: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    colorPalette: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          name: { type: Type.STRING },
                          hex: { type: Type.STRING },
                        },
                        required: ['name', 'hex'],
                      },
                    },
                    stylingAdvice: { type: Type.STRING },
                  },
                  required: ['lookName', 'occasion', 'pairingPieces', 'colorPalette', 'stylingAdvice'],
                },
              },
            },
            required: ['itemAnalysis', 'outfitIdeas'],
          },
        },
      });

      const result = JSON.parse(jsonText || '{}');
      if (!result?.itemAnalysis?.detectedItem || !Array.isArray(result?.outfitIdeas) || result.outfitIdeas.length === 0) {
        throw new Error('INVALID_AI_RESPONSE: Incomplete clothing photo analysis returned.');
      }
      return res.json({ success: true, source: 'ai', model, result });
    } catch (err: unknown) {
      console.error('Image styling failed:', sanitizeErrorForLog(err));
      return sendGeminiError(res, err);
    }
  } catch (error: unknown) {
    console.error('Error styling uploaded item:', sanitizeErrorForLog(error));
    return sendGeminiError(res, error);
  }
});

const SKIN_TONE_PIECE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    name: { type: Type.STRING },
    category: { type: Type.STRING },
    color: { type: Type.STRING },
    hex: { type: Type.STRING },
    description: { type: Type.STRING },
    materialOrFit: { type: Type.STRING },
  },
  required: ['name', 'category', 'color', 'hex', 'description'],
};

const SKIN_TONE_OUTFIT_LIST_SCHEMA = {
  type: Type.ARRAY,
  items: {
    type: Type.OBJECT,
    properties: {
      id: { type: Type.STRING },
      title: { type: Type.STRING },
      vibeTag: { type: Type.STRING },
      occasion: { type: Type.STRING },
      top: SKIN_TONE_PIECE_SCHEMA,
      bottom: SKIN_TONE_PIECE_SCHEMA,
      outerwear: SKIN_TONE_PIECE_SCHEMA,
      footwear: SKIN_TONE_PIECE_SCHEMA,
      accessories: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            category: { type: Type.STRING },
            color: { type: Type.STRING },
            hex: { type: Type.STRING },
            description: { type: Type.STRING },
            specificCategory: { type: Type.STRING },
            searchQuery: { type: Type.STRING },
          },
          required: ['name', 'category', 'color', 'hex', 'description'],
        },
      },
      colorPalette: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            hex: { type: Type.STRING },
          },
          required: ['name', 'hex'],
        },
      },
      stylistExplanation: { type: Type.STRING },
      proStylingTips: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
      },
    },
    required: ['title', 'vibeTag', 'occasion', 'top', 'bottom', 'footwear', 'accessories', 'colorPalette', 'stylistExplanation', 'proStylingTips'],
  },
};

const SKIN_TONE_RECOMMENDATION_FIELDS_SCHEMA = {
  styleRecommendations: {
    type: Type.OBJECT,
    properties: {
      contrastLevel: { type: Type.STRING },
      recommendedFabrics: { type: Type.ARRAY, items: { type: Type.STRING } },
      dos: { type: Type.ARRAY, items: { type: Type.STRING } },
      cautions: { type: Type.ARRAY, items: { type: Type.STRING } },
      explanation: { type: Type.STRING },
    },
    required: ['contrastLevel', 'recommendedFabrics', 'dos', 'cautions', 'explanation'],
  },
  outfitRecommendations: SKIN_TONE_OUTFIT_LIST_SCHEMA,
  hairstyles: {
    type: Type.ARRAY,
    items: {
      type: Type.OBJECT,
      properties: {
        name: { type: Type.STRING },
        whyItWorks: { type: Type.STRING },
        stylingTip: { type: Type.STRING },
        maintenanceLevel: { type: Type.STRING },
      },
      required: ['name', 'whyItWorks', 'stylingTip', 'maintenanceLevel'],
    },
  },
  smartAccessories: {
    type: Type.ARRAY,
    items: {
      type: Type.OBJECT,
      properties: {
        name: { type: Type.STRING },
        category: { type: Type.STRING },
        description: { type: Type.STRING },
        metalOrColor: { type: Type.STRING },
      },
      required: ['name', 'category', 'description', 'metalOrColor'],
    },
  },
};

// Endpoint 4: Advanced Skin Tone & Undertone Analysis
app.post('/api/gemini/analyze-skin-tone', requireAuth, aiRateLimiter, async (req: Request, res: Response) => {
  try {
    const { imageBase64, mimeType, selectedOccasion, userProfile } = req.body || {};

    const validatedImage = parseAndValidateBase64Image(imageBase64, mimeType);
    if ('error' in validatedImage) {
      return res.status(validatedImage.status).json({
        success: false,
        source: 'error',
        code: validatedImage.code,
        retryable: false,
        error: validatedImage.error,
      });
    }

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        success: false,
        source: 'error',
        code: 'AI_NOT_CONFIGURED',
        retryable: false,
        error: 'StyleAI skin tone analysis is not configured yet. Please set GEMINI_API_KEY in Settings > Secrets.',
      });
    }

    const imagePart = {
      inlineData: {
        data: validatedImage.data,
        mimeType: validatedImage.mimeType,
      },
    };

    const userContextStr = userProfile
      ? `User Context: Gender/Style: ${userProfile.gender || 'Not specified'}, Body: ${
          userProfile.bodyType || 'Not specified'
        }, Height/Fit: ${userProfile.heightFit || 'Not specified'}, Vibes: ${
          (userProfile.preferredStyles || []).join(', ') || 'Versatile'
        }.`
      : '';

    const textPart = {
      text: `Analyze the portrait or skin surface photo for fashion color harmony styling.
Identify estimated skin tone category and undertone (Warm, Cool, or Neutral).
Suggest recommended clothing colors (with names and hex codes), recommended neutrals, accent colors, less complementary colors to avoid, and recommended jewelry metal (Gold, Silver, or Rose Gold).
Include the exact disclaimer: "Skin tone and undertone results are AI-generated visual estimates for fashion color harmonizing and are not medical or definitive classifications."

Also generate complete personalized styling guidance based on this color harmony:
${userContextStr}
Occasion Focus: ${selectedOccasion || 'Versatile / All Occasions'}

Provide:
1. styleRecommendations: contrastLevel, recommendedFabrics, 3-4 styling dos, 2-3 cautions, and explanation of why these recommendations complement the user's color harmony.
2. outfitRecommendations: Generate 3 complete, distinct outfit suggestions tailored to the color harmony and user profile. Each outfit must include id, title, vibeTag, occasion, top, bottom, optional outerwear, footwear, accessories, colorPalette, stylistExplanation, and proStylingTips.
3. hairstyles: 2-3 hairstyle recommendations complementing the looks and skin tone with name, whyItWorks, stylingTip, maintenanceLevel ('Easy' | 'Moderate' | 'High').
4. smartAccessories: 4-6 accessory recommendations (Earrings, Necklace, Watch, Bracelet, Rings, Handbag, Belt, Sunglasses, Scarf) tailored to the recommended metal and palette.`,
    };

    try {
      const { text: jsonText, model } = await generateWithFallback(ai, {
        contents: { parts: [imagePart, textPart] },
        config: {
          systemInstruction:
            'You are StyleAI Skin Tone & Color Analysis Specialist. Return complete structured color harmony, styling recommendations, outfits, hairstyles, and accessories in JSON format.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              skinToneCategory: { type: Type.STRING },
              undertone: { type: Type.STRING },
              recommendedColors: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: { name: { type: Type.STRING }, hex: { type: Type.STRING } },
                  required: ['name', 'hex'],
                },
              },
              recommendedNeutrals: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: { name: { type: Type.STRING }, hex: { type: Type.STRING } },
                  required: ['name', 'hex'],
                },
              },
              accentColors: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: { name: { type: Type.STRING }, hex: { type: Type.STRING } },
                  required: ['name', 'hex'],
                },
              },
              lessComplementaryColors: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: { name: { type: Type.STRING }, hex: { type: Type.STRING } },
                  required: ['name', 'hex'],
                },
              },
              recommendedJewelryMetal: { type: Type.STRING },
              disclaimer: { type: Type.STRING },
              ...SKIN_TONE_RECOMMENDATION_FIELDS_SCHEMA,
            },
            required: [
              'skinToneCategory',
              'undertone',
              'recommendedColors',
              'recommendedNeutrals',
              'accentColors',
              'lessComplementaryColors',
              'recommendedJewelryMetal',
              'disclaimer',
              'styleRecommendations',
              'outfitRecommendations',
              'hairstyles',
              'smartAccessories',
            ],
          },
        },
      });

      const parsed = JSON.parse(jsonText || '{}');
      const normalizedResult = sanitizeSkinToneResult(parsed);

      if (
        !normalizedResult.skinToneCategory ||
        !Array.isArray(normalizedResult.recommendedColors) ||
        normalizedResult.recommendedColors.length === 0
      ) {
        throw new Error('INVALID_AI_RESPONSE: Incomplete skin tone analysis returned.');
      }

      return res.json({ success: true, source: 'ai', model, result: normalizedResult });
    } catch (err: unknown) {
      console.error('Skin tone analysis failed:', sanitizeErrorForLog(err));
      return sendGeminiError(res, err);
    }
  } catch (error: unknown) {
    console.error('Error analyzing skin tone:', sanitizeErrorForLog(error));
    return sendGeminiError(res, error);
  }
});

function inferSpecificCategory(name: string): string {
  if (!name || typeof name !== 'string') return 'Accessory';
  const n = name.toLowerCase();
  if (n.includes('earring') || n.includes('hoop') || n.includes('stud') || n.includes('drop')) return 'Earrings';
  if (n.includes('necklace') || n.includes('pendant') || n.includes('chain') || n.includes('choker') || n.includes('pendant')) return 'Necklace';
  if (n.includes('clutch') || n.includes('bag') || n.includes('handbag') || n.includes('crossbody') || n.includes('tote') || n.includes('purse') || n.includes('satchel')) return 'Handbag';
  if (n.includes('watch')) return 'Watch';
  if (n.includes('belt')) return 'Belt';
  if (n.includes('sunglass') || n.includes('shade') || n.includes('aviator') || n.includes('eyewear') || n.includes('glasses')) return 'Sunglasses';
  if (n.includes('ring')) return 'Rings';
  if (n.includes('bracelet') || n.includes('bangle') || n.includes('cuff')) return 'Bracelet';
  if (n.includes('scarf') || n.includes('wrap') || n.includes('stole')) return 'Scarf';
  return 'Accessory';
}

function formatSingleAccessory(acc: any): any {
  if (!acc) return null;
  if (typeof acc === 'string') {
    const trimmed = acc.trim();
    if (!trimmed || trimmed.toLowerCase() === 'accessory' || trimmed.toLowerCase().startsWith('accessory ') || trimmed.toLowerCase() === 'n/a') return null;
    const cat = inferSpecificCategory(trimmed);
    return {
      name: trimmed,
      category: 'accessory',
      color: 'Coordinated',
      hex: '#D4AF37',
      description: `Curated ${cat.toLowerCase()} piece to complement the ensemble.`,
      specificCategory: cat,
      searchQuery: trimmed,
    };
  }

  if (typeof acc === 'object') {
    const rawName = (acc.name || acc.title || acc.item || acc.accessory || '').trim();
    if (!rawName || rawName.toLowerCase() === 'accessory' || rawName.toLowerCase().startsWith('accessory ') || rawName.toLowerCase() === 'n/a') return null;

    const cat = acc.specificCategory && acc.specificCategory !== 'Accessory' 
      ? acc.specificCategory 
      : inferSpecificCategory(rawName);
    const color = acc.color || 'Coordinated';
    const material = acc.material || acc.materialOrFit || undefined;
    const description = acc.description || `Stylish ${rawName.toLowerCase()} designed to elevate this outfit.`;
    const searchQuery = acc.searchQuery || `${color !== 'Coordinated' ? color + ' ' : ''}${rawName} ${material ? material : ''}`.replace(/\s+/g, ' ').trim();

    return {
      name: rawName,
      category: 'accessory',
      color,
      hex: acc.hex || '#D4AF37',
      description,
      material,
      materialOrFit: material,
      specificCategory: cat,
      searchQuery,
    };
  }

  return null;
}

function normalizeAccessories(accessoriesInput: any, fallbackAccessories: any[] = []): any[] {
  if (!Array.isArray(accessoriesInput) || accessoriesInput.length === 0) {
    return (fallbackAccessories || []).map(formatSingleAccessory).filter(Boolean);
  }

  const normalized = accessoriesInput
    .map((acc: any) => formatSingleAccessory(acc))
    .filter((acc: any) => acc && acc.name && acc.name.trim() && acc.name.trim().toLowerCase() !== 'accessory' && !acc.name.trim().toLowerCase().startsWith('accessory '));

  if (normalized.length === 0 && fallbackAccessories && fallbackAccessories.length > 0) {
    return fallbackAccessories.map(formatSingleAccessory).filter(Boolean);
  }

  return normalized;
}

// Structural normalizer for AI skin tone analysis results (never injects unrelated static outfits)
function sanitizeSkinToneResult(parsed: any) {
  const result: any = parsed && typeof parsed === 'object' ? { ...parsed } : {};

  result.recommendedColors = Array.isArray(result.recommendedColors) ? result.recommendedColors : [];
  result.recommendedNeutrals = Array.isArray(result.recommendedNeutrals) ? result.recommendedNeutrals : [];
  result.accentColors = Array.isArray(result.accentColors) ? result.accentColors : [];
  result.lessComplementaryColors = Array.isArray(result.lessComplementaryColors) ? result.lessComplementaryColors : [];

  if (result.styleRecommendations && typeof result.styleRecommendations === 'object') {
    result.styleRecommendations = {
      contrastLevel: result.styleRecommendations.contrastLevel || 'Medium Contrast',
      recommendedFabrics: Array.isArray(result.styleRecommendations.recommendedFabrics)
        ? result.styleRecommendations.recommendedFabrics
        : [],
      dos: Array.isArray(result.styleRecommendations.dos) ? result.styleRecommendations.dos : [],
      cautions: Array.isArray(result.styleRecommendations.cautions) ? result.styleRecommendations.cautions : [],
      explanation: result.styleRecommendations.explanation || '',
    };
  } else {
    result.styleRecommendations = undefined;
  }

  if (Array.isArray(result.outfitRecommendations)) {
    result.outfitRecommendations = result.outfitRecommendations
      .filter((look: any) => look && typeof look === 'object' && look.title && look.top?.name && look.bottom?.name && look.footwear?.name)
      .map((look: any, idx: number) => ({
        id: look.id || `look-${idx}-${Date.now()}`,
        title: look.title,
        vibeTag: look.vibeTag || 'Tailored Style',
        occasion: look.occasion || 'Everyday',
        top: look.top,
        bottom: look.bottom,
        footwear: look.footwear,
        outerwear: look.outerwear && typeof look.outerwear === 'object' && look.outerwear.name ? look.outerwear : undefined,
        accessories: normalizeAccessories(look.accessories, []),
        colorPalette: Array.isArray(look.colorPalette) ? look.colorPalette : [],
        stylistExplanation: look.stylistExplanation || '',
        proStylingTips: Array.isArray(look.proStylingTips) ? look.proStylingTips : [],
        createdAt: look.createdAt || new Date().toISOString(),
      }));
  } else {
    result.outfitRecommendations = [];
  }

  result.hairstyles = Array.isArray(result.hairstyles) ? result.hairstyles : [];
  result.smartAccessories = Array.isArray(result.smartAccessories) ? result.smartAccessories : [];

  result.disclaimer =
    result.disclaimer ||
    'Skin tone and undertone results are AI-generated visual estimates for fashion color harmonizing and are not medical or definitive classifications.';

  return result;
}

// Endpoint 4b: Generate / Refresh Skin Tone Recommendations for New Occasions
app.post('/api/gemini/generate-skin-tone-recommendations', requireAuth, aiRateLimiter, async (req: Request, res: Response) => {
  try {
    const { skinToneCategory, undertone, recommendedColors, selectedOccasion, userProfile } = req.body || {};
    const ai = getGeminiClient();

    if (!ai) {
      return res.status(503).json({
        success: false,
        source: 'error',
        code: 'AI_NOT_CONFIGURED',
        retryable: false,
        error: 'StyleAI recommendation refresh is not configured yet. Please set GEMINI_API_KEY in Settings > Secrets.',
      });
    }

    const paletteSummary =
      Array.isArray(recommendedColors) && recommendedColors.length > 0
        ? recommendedColors.slice(0, 20).map((c: any) => `${c.name} (${c.hex})`).join(', ')
        : 'Not specified';

    const promptText = `Generate updated personalized fashion recommendations for a user with:
Skin Tone: ${skinToneCategory || 'Not specified'} (${undertone || 'Neutral'} Undertone)
Recommended Palette: ${paletteSummary}
Jewelry Metal: ${userProfile?.recommendedJewelryMetal || 'Gold / Silver'}
Target Occasion: ${selectedOccasion || 'Casual'}
User Profile Context: Gender: ${userProfile?.gender || 'Unspecified'}, Body: ${
      userProfile?.bodyType || 'Unspecified'
    }, Vibes: ${(userProfile?.preferredStyles || []).join(', ') || 'Modern'}.

Return structured JSON with:
1. styleRecommendations: contrastLevel, recommendedFabrics, dos, cautions, explanation.
2. outfitRecommendations: 3 distinct looks with id, title, vibeTag, occasion, top, bottom, optional outerwear, footwear, accessories, colorPalette, stylistExplanation, proStylingTips. Accessories MUST be specific items (e.g. "Gold Hoop Earrings", "Structured Handbag") with specificCategory, color, hex, and description. NEVER return generic "Accessory".
3. hairstyles: 2-3 hairstyle recommendations with name, whyItWorks, stylingTip, maintenanceLevel ('Easy'|'Moderate'|'High').
4. smartAccessories: 4-6 specific accessory recommendations.`;

    try {
      const { text: jsonText, model } = await generateWithFallback(ai, {
        contents: promptText,
        config: {
          systemInstruction:
            'You are StyleAI Senior Fashion Stylist. Return detailed outfit recommendations, hairstyles, and accessories matching the color harmony in JSON format.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: SKIN_TONE_RECOMMENDATION_FIELDS_SCHEMA,
            required: ['styleRecommendations', 'outfitRecommendations', 'hairstyles', 'smartAccessories'],
          },
        },
      });

      const parsed = JSON.parse(jsonText || '{}');
      const sanitized = sanitizeSkinToneResult(parsed);

      if (!Array.isArray(sanitized.outfitRecommendations) || sanitized.outfitRecommendations.length === 0) {
        throw new Error('INVALID_AI_RESPONSE: No valid outfit recommendations returned on refresh.');
      }

      return res.json({
        success: true,
        source: 'ai',
        model,
        styleRecommendations: sanitized.styleRecommendations,
        outfitRecommendations: sanitized.outfitRecommendations,
        hairstyles: sanitized.hairstyles,
        smartAccessories: sanitized.smartAccessories,
      });
    } catch (err: unknown) {
      console.error('Skin tone recommendation refresh failed:', sanitizeErrorForLog(err));
      return sendGeminiError(res, err);
    }
  } catch (error: unknown) {
    console.error('Error generating skin tone recommendations:', sanitizeErrorForLog(error));
    return sendGeminiError(res, error);
  }
});

// Endpoint 3: AI Fashion Chatbot Assistant
app.post('/api/gemini/chat-assistant', requireAuth, aiRateLimiter, async (req: Request, res: Response) => {
  try {
    const { messages, userProfile, currentOutfit } = req.body || {};
    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({
        success: false,
        code: 'EMPTY_MESSAGE',
        retryable: false,
        error: 'Please enter a styling question before sending.',
      });
    }

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        success: false,
        source: 'error',
        code: 'AI_NOT_CONFIGURED',
        retryable: false,
        error: 'StyleAI Assistant is not configured yet. Please set GEMINI_API_KEY in Settings > Secrets.',
      });
    }

    const conversationHistory = messages
      .filter((m: any) => m && typeof m.text === 'string' && !m.isError)
      .slice(-30)
      .map((m: any) => `${m.sender === 'user' ? 'User' : 'StyleAI Assistant'}: ${m.text.slice(0, 4000)}`)
      .join('\n');

    if (!conversationHistory.trim()) {
      return res.status(400).json({
        success: false,
        code: 'EMPTY_MESSAGE',
        retryable: false,
        error: 'Please enter a valid styling question before sending.',
      });
    }

    const systemPrompt = `You are StyleAI Assistant, an elite fashion director, color analyst, and personal stylist.
Your advice is concise, encouraging, highly structured, and deeply fashion-forward.

User Profile Context:
- Name: ${userProfile?.name || 'User'}
- Gender Target: ${userProfile?.gender || "Women's / Unisex"}
- Skin Tone: ${userProfile?.skinTone || 'Not specified'}
- Body Silhouette: ${userProfile?.bodyType || 'Standard'}
- Favorite Colors: ${userProfile?.favoriteColors?.length ? userProfile.favoriteColors.join(', ') : 'Neutrals'}
- Preferred Styles: ${userProfile?.preferredStyles?.length ? userProfile.preferredStyles.join(', ') : 'Smart Casual'}

Current Active Outfit Recommendation: ${
      currentOutfit
        ? `${currentOutfit.title} (${currentOutfit.top?.name || ''}, ${currentOutfit.bottom?.name || ''}, ${currentOutfit.footwear?.name || ''})`
        : 'None'
    }

Guidelines for your response:
1. Always adapt recommendations to the user's skin tone, gender target, body type, and preferred style when relevant.
2. Structure your suggestions clearly using bullet points and bold headings (Clothing, Footwear, Accessories, Color Palette, Hairstyle/Grooming, Styling Tips).
3. When helpful, suggest checking platforms like Myntra, Amazon, AJIO, Zara, or H&M for items.
4. Keep the tone warm, confident, and inspiring. Avoid long fluff; focus on actionable styling advice.`;

    const userPrompt = `Conversation History:\n${conversationHistory}\n\nPlease answer the user's latest message naturally and concisely.`;

    try {
      const { text: replyText, model } = await generateWithFallback(ai, {
        contents: userPrompt,
        config: {
          systemInstruction: systemPrompt,
        },
      });

      if (!replyText) {
        throw new Error('INVALID_AI_RESPONSE: Empty chat reply returned.');
      }

      return res.json({ success: true, source: 'ai', model, reply: replyText });
    } catch (err: unknown) {
      console.error('Chat assistant failed:', sanitizeErrorForLog(err));
      return sendGeminiError(res, err);
    }
  } catch (error: unknown) {
    console.error('Error in chat assistant:', sanitizeErrorForLog(error));
    return sendGeminiError(res, error);
  }
});

// Fallback JSON Error Handler for /api routes (prevents stack trace leakage)
app.use('/api', (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error('Unhandled API error:', sanitizeErrorForLog(err));
  if (res.headersSent) return;
  res.status(500).json({
    success: false,
    code: 'INTERNAL_SERVER_ERROR',
    error: 'An unexpected error occurred. Please try again.',
  });
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`StyleAI Server running on http://0.0.0.0:${PORT}`);
  });

  const shutdown = () => {
    clearInterval(cleanupTimer);
    server.close(() => {
      try {
        closeDatabase();
      } catch {
        // ignore close errors
      }
      process.exit(0);
    });
  };

  process.once('SIGTERM', shutdown);
  process.once('SIGINT', shutdown);
}

startServer();
