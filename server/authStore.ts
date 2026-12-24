import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import Database from 'better-sqlite3';
import argon2 from 'argon2';

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  salt: string;
  passwordAlgorithm: 'argon2id' | 'pbkdf2-sha512-10000';
  createdAt: string;
  updatedAt?: string;
}

export interface ActiveSession {
  tokenHash: string;
  userId: string;
  csrfToken: string;
  rememberMe: boolean;
  createdAt: number;
  expiresAt: number;
}

export interface UserDataPayload {
  profile?: any;
  wardrobe?: any[];
  savedLooks?: any[];
  historyLooks?: any[];
}

interface LegacyJsonUser {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  salt?: string;
  createdAt?: string;
}

const DATA_DIR = path.join(process.cwd(), 'data');
const DEFAULT_DB_PATH = path.join(DATA_DIR, 'styleai.db');
const LEGACY_USERS_FILE = path.join(DATA_DIR, 'users.json');
const LEGACY_USER_DATA_FILE = path.join(DATA_DIR, 'userData.json');

// OWASP-aligned Argon2id parameters (64 MiB memory, 3 iterations, 1 thread, 32-byte hash)
// argon2 automatically generates a unique 16-byte cryptographically secure random salt per hash.
export const ARGON2_OPTIONS: argon2.HashOptions & { raw: false } = {
  type: argon2.argon2id,
  memoryCost: 65536,
  timeCost: 3,
  parallelism: 1,
  hashLength: 32,
  raw: false,
};

const DB_PATH = process.env.STYLEAI_DB_PATH
  ? path.resolve(process.env.STYLEAI_DB_PATH)
  : DEFAULT_DB_PATH;

const dbDir = path.dirname(DB_PATH);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.pragma('busy_timeout = 5000');

function runMigrations(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      applied_at TEXT NOT NULL
    );
  `);

  const hasMigration = (name: string): boolean => {
    const row = db
      .prepare('SELECT 1 FROM schema_migrations WHERE name = ?')
      .get(name) as { 1: number } | undefined;
    return Boolean(row);
  };

  const recordMigration = (name: string): void => {
    db.prepare('INSERT INTO schema_migrations (name, applied_at) VALUES (?, ?)').run(
      name,
      new Date().toISOString()
    );
  };

  if (!hasMigration('001_initial_schema')) {
    const migrate001 = db.transaction(() => {
      db.exec(`
        CREATE TABLE IF NOT EXISTS users (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          email TEXT UNIQUE NOT NULL,
          password_hash TEXT NOT NULL,
          salt TEXT NOT NULL DEFAULT '',
          password_algorithm TEXT NOT NULL DEFAULT 'argon2id',
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS sessions (
          token_hash TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          csrf_token TEXT NOT NULL,
          remember_me INTEGER NOT NULL DEFAULT 1,
          created_at INTEGER NOT NULL,
          expires_at INTEGER NOT NULL,
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );

        CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
        CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at);

        CREATE TABLE IF NOT EXISTS password_reset_tokens (
          token_hash TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          created_at INTEGER NOT NULL,
          expires_at INTEGER NOT NULL,
          used_at INTEGER,
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );

        CREATE INDEX IF NOT EXISTS idx_reset_tokens_user_id ON password_reset_tokens(user_id);
        CREATE INDEX IF NOT EXISTS idx_reset_tokens_expires_at ON password_reset_tokens(expires_at);

        CREATE TABLE IF NOT EXISTS user_data (
          user_id TEXT PRIMARY KEY,
          profile_json TEXT NOT NULL,
          wardrobe_json TEXT NOT NULL,
          saved_looks_json TEXT NOT NULL,
          history_looks_json TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );
      `);
      recordMigration('001_initial_schema');
    });
    migrate001();
  }

  // Safely migrate legacy JSON user accounts & user data into SQLite once (only for default DB path)
  const isDefaultDb = path.resolve(DB_PATH) === path.resolve(DEFAULT_DB_PATH);
  if (isDefaultDb && !hasMigration('002_import_legacy_json')) {
    const migrate002 = db.transaction(() => {
      const nowIso = new Date().toISOString();

      if (fs.existsSync(LEGACY_USERS_FILE)) {
        try {
          const rawUsers = JSON.parse(
            fs.readFileSync(LEGACY_USERS_FILE, 'utf-8')
          ) as Record<string, LegacyJsonUser>;
          const insertUserStmt = db.prepare(`
            INSERT OR IGNORE INTO users (
              id, name, email, password_hash, salt, password_algorithm, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
          `);

          for (const legacyUser of Object.values(rawUsers || {})) {
            if (!legacyUser?.id || !legacyUser?.email || !legacyUser?.passwordHash) continue;
            const algorithm = legacyUser.passwordHash.startsWith('$argon2id$')
              ? 'argon2id'
              : 'pbkdf2-sha512-10000';
            insertUserStmt.run(
              legacyUser.id,
              (legacyUser.name || '').trim() || 'StyleAI Member',
              legacyUser.email.toLowerCase().trim(),
              legacyUser.passwordHash,
              legacyUser.salt || '',
              algorithm,
              legacyUser.createdAt || nowIso,
              nowIso
            );
          }
        } catch (err) {
          console.error('Legacy users.json import warning:', err instanceof Error ? err.message : 'parse error');
        }
      }

      if (fs.existsSync(LEGACY_USER_DATA_FILE)) {
        try {
          const rawData = JSON.parse(
            fs.readFileSync(LEGACY_USER_DATA_FILE, 'utf-8')
          ) as Record<string, UserDataPayload>;
          const checkUserExists = db.prepare('SELECT 1 FROM users WHERE id = ?');
          const insertUserDataStmt = db.prepare(`
            INSERT OR IGNORE INTO user_data (
              user_id, profile_json, wardrobe_json, saved_looks_json, history_looks_json, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?)
          `);

          for (const [userId, payload] of Object.entries(rawData || {})) {
            if (!checkUserExists.get(userId)) continue;
            insertUserDataStmt.run(
              userId,
              JSON.stringify(payload?.profile ?? {}),
              JSON.stringify(Array.isArray(payload?.wardrobe) ? payload.wardrobe : []),
              JSON.stringify(Array.isArray(payload?.savedLooks) ? payload.savedLooks : []),
              JSON.stringify(Array.isArray(payload?.historyLooks) ? payload.historyLooks : []),
              nowIso
            );
          }
        } catch (err) {
          console.error('Legacy userData.json import warning:', err instanceof Error ? err.message : 'parse error');
        }
      }

      recordMigration('002_import_legacy_json');
    });
    migrate002();
  }
}

runMigrations();

export function getAppliedMigrations(): string[] {
  const rows = db
    .prepare('SELECT name FROM schema_migrations ORDER BY id ASC')
    .all() as Array<{ name: string }>;
  return rows.map((r) => r.name);
}

// ==========================================
// Password Hashing & Transparent Migration
// ==========================================

export async function hashPassword(password: string): Promise<string> {
  return argon2.hash(password, ARGON2_OPTIONS);
}

function verifyLegacyPbkdf2(password: string, salt: string, storedHexHash: string): boolean {
  if (!salt || !storedHexHash) return false;
  try {
    const derived = crypto.pbkdf2Sync(password, salt, 10000, 64, 'sha512');
    const stored = Buffer.from(storedHexHash, 'hex');
    if (stored.length !== derived.length) return false;
    return crypto.timingSafeEqual(derived, stored);
  } catch {
    return false;
  }
}

export async function verifyPassword(
  password: string,
  user: UserAccount
): Promise<{ valid: boolean; needsRehash: boolean }> {
  if (!password || !user?.passwordHash) {
    return { valid: false, needsRehash: false };
  }

  if (user.passwordHash.startsWith('$argon2')) {
    try {
      const valid = await argon2.verify(user.passwordHash, password);
      if (!valid) return { valid: false, needsRehash: false };
      const needsRehash = argon2.needsRehash(user.passwordHash, ARGON2_OPTIONS);
      return { valid: true, needsRehash };
    } catch {
      return { valid: false, needsRehash: false };
    }
  }

  // Legacy PBKDF2-SHA512 (10,000 iterations) verification with constant-time compare
  const valid = verifyLegacyPbkdf2(password, user.salt, user.passwordHash);
  return { valid, needsRehash: valid };
}

export async function upgradeUserPasswordHash(userId: string, plainPassword: string): Promise<void> {
  const newHash = await hashPassword(plainPassword);
  db.prepare(
    `UPDATE users
     SET password_hash = ?, salt = '', password_algorithm = 'argon2id', updated_at = ?
     WHERE id = ?`
  ).run(newHash, new Date().toISOString(), userId);
}

// ==========================================
// User CRUD
// ==========================================

function mapUserRow(row: any): UserAccount | null {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    passwordHash: row.password_hash,
    salt: row.salt || '',
    passwordAlgorithm:
      row.password_algorithm === 'pbkdf2-sha512-10000' ? 'pbkdf2-sha512-10000' : 'argon2id',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function findUserByEmail(email: string): UserAccount | null {
  const normalized = email.toLowerCase().trim();
  const row = db
    .prepare('SELECT * FROM users WHERE LOWER(email) = ? LIMIT 1')
    .get(normalized);
  return mapUserRow(row);
}

export function findUserById(id: string): UserAccount | null {
  const row = db.prepare('SELECT * FROM users WHERE id = ? LIMIT 1').get(id);
  return mapUserRow(row);
}

export async function createUser(
  name: string,
  email: string,
  password: string
): Promise<UserAccount> {
  const passwordHash = await hashPassword(password);
  const id = 'usr_' + Date.now() + '_' + crypto.randomBytes(6).toString('hex');
  const nowIso = new Date().toISOString();
  const cleanName = name.trim();
  const normalizedEmail = email.toLowerCase().trim();

  const defaultProfile = {
    name: cleanName,
    gender: '',
    bodyType: '',
    skinTone: '',
    undertone: '',
    favoriteColors: [],
    preferredStyles: [],
    heightNotes: '',
    heightFit: '',
  };

  const insertTx = db.transaction(() => {
    db.prepare(
      `INSERT INTO users (
        id, name, email, password_hash, salt, password_algorithm, created_at, updated_at
      ) VALUES (?, ?, ?, ?, '', 'argon2id', ?, ?)`
    ).run(id, cleanName, normalizedEmail, passwordHash, nowIso, nowIso);

    db.prepare(
      `INSERT INTO user_data (
        user_id, profile_json, wardrobe_json, saved_looks_json, history_looks_json, updated_at
      ) VALUES (?, ?, '[]', '[]', '[]', ?)`
    ).run(id, JSON.stringify(defaultProfile), nowIso);
  });

  insertTx();

  return {
    id,
    name: cleanName,
    email: normalizedEmail,
    passwordHash,
    salt: '',
    passwordAlgorithm: 'argon2id',
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

// ==========================================
// Persistent Session Management (SQLite)
// ==========================================

export function hashToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

export function cleanupExpiredRecords(): void {
  const now = Date.now();
  db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(now);
  db.prepare('DELETE FROM password_reset_tokens WHERE expires_at <= ? OR used_at IS NOT NULL').run(
    now
  );
}

// Clean up stale rows at startup
cleanupExpiredRecords();

export function createSession(
  userId: string,
  rememberMe: boolean = true
): { rawToken: string; csrfToken: string; expiresAt: number; maxAgeMs: number } {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(rawToken);
  const csrfToken = crypto.randomBytes(32).toString('hex');
  const maxAgeMs = rememberMe ? 30 * 24 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000;
  const createdAt = Date.now();
  const expiresAt = createdAt + maxAgeMs;

  db.prepare(
    `INSERT INTO sessions (token_hash, user_id, csrf_token, remember_me, created_at, expires_at)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(tokenHash, userId, csrfToken, rememberMe ? 1 : 0, createdAt, expiresAt);

  return { rawToken, csrfToken, expiresAt, maxAgeMs };
}

export function getSessionByToken(rawToken: string): ActiveSession | null {
  if (!rawToken || typeof rawToken !== 'string') return null;
  const trimmed = rawToken.trim();
  if (trimmed.length < 32 || trimmed.length > 256) return null;

  const tokenHash = hashToken(trimmed);
  const row = db
    .prepare('SELECT * FROM sessions WHERE token_hash = ? LIMIT 1')
    .get(tokenHash) as
    | {
        token_hash: string;
        user_id: string;
        csrf_token: string;
        remember_me: number;
        created_at: number;
        expires_at: number;
      }
    | undefined;

  if (!row) return null;

  if (Date.now() > row.expires_at) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
    return null;
  }

  return {
    tokenHash: row.token_hash,
    userId: row.user_id,
    csrfToken: row.csrf_token,
    rememberMe: row.remember_me === 1,
    createdAt: row.created_at,
    expiresAt: row.expires_at,
  };
}

export function invalidateSession(rawToken: string): boolean {
  if (!rawToken || typeof rawToken !== 'string') return false;
  const tokenHash = hashToken(rawToken.trim());
  const result = db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
  return result.changes > 0;
}

export function invalidateAllSessionsForUser(userId: string): number {
  const result = db.prepare('DELETE FROM sessions WHERE user_id = ?').run(userId);
  return result.changes;
}

// ==========================================
// Single-Use Time-Limited Password Reset Tokens
// ==========================================

export function createPasswordResetToken(
  userId: string,
  ttlMs: number = 30 * 60 * 1000
): { rawToken: string; tokenHash: string; expiresAt: number } {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(rawToken);
  const createdAt = Date.now();
  const expiresAt = createdAt + ttlMs;

  const tx = db.transaction(() => {
    // Invalidate any previous unused reset tokens for this user
    db.prepare('DELETE FROM password_reset_tokens WHERE user_id = ?').run(userId);
    db.prepare(
      `INSERT INTO password_reset_tokens (token_hash, user_id, created_at, expires_at, used_at)
       VALUES (?, ?, ?, ?, NULL)`
    ).run(tokenHash, userId, createdAt, expiresAt);
  });

  tx();

  return { rawToken, tokenHash, expiresAt };
}

export function deletePasswordResetTokenByHash(tokenHash: string): void {
  db.prepare('DELETE FROM password_reset_tokens WHERE token_hash = ?').run(tokenHash);
}

export async function consumePasswordResetTokenAndUpdatePassword(
  rawToken: string,
  newPassword: string
): Promise<{ ok: true; userId: string } | { ok: false; reason: 'invalid' | 'expired' | 'used' }> {
  if (!rawToken || typeof rawToken !== 'string') {
    return { ok: false, reason: 'invalid' };
  }
  const trimmed = rawToken.trim();
  if (!trimmed) {
    return { ok: false, reason: 'invalid' };
  }

  const incomingHash = hashToken(trimmed);
  const row = db
    .prepare('SELECT token_hash, user_id, expires_at, used_at FROM password_reset_tokens WHERE token_hash = ? LIMIT 1')
    .get(incomingHash) as
    | { token_hash: string; user_id: string; expires_at: number; used_at: number | null }
    | undefined;

  if (!row) {
    return { ok: false, reason: 'invalid' };
  }

  // Constant-time hash comparison
  const storedBuf = Buffer.from(row.token_hash, 'hex');
  const incomingBuf = Buffer.from(incomingHash, 'hex');
  if (storedBuf.length !== incomingBuf.length || !crypto.timingSafeEqual(storedBuf, incomingBuf)) {
    return { ok: false, reason: 'invalid' };
  }

  if (row.used_at !== null) {
    return { ok: false, reason: 'used' };
  }

  if (Date.now() > row.expires_at) {
    db.prepare('DELETE FROM password_reset_tokens WHERE token_hash = ?').run(row.token_hash);
    return { ok: false, reason: 'expired' };
  }

  const newPasswordHash = await hashPassword(newPassword);
  const now = Date.now();
  const nowIso = new Date().toISOString();

  let consumed = false;
  const tx = db.transaction(() => {
    const consumeRes = db
      .prepare(
        `UPDATE password_reset_tokens
         SET used_at = ?
         WHERE token_hash = ? AND used_at IS NULL AND expires_at > ?`
      )
      .run(now, row.token_hash, now);

    if (consumeRes.changes !== 1) {
      return;
    }

    db.prepare(
      `UPDATE users
       SET password_hash = ?, salt = '', password_algorithm = 'argon2id', updated_at = ?
       WHERE id = ?`
    ).run(newPasswordHash, nowIso, row.user_id);

    // Revoke all remaining reset tokens and all active sessions for this user
    db.prepare('DELETE FROM password_reset_tokens WHERE user_id = ? AND token_hash != ?').run(
      row.user_id,
      row.token_hash
    );
    db.prepare('DELETE FROM sessions WHERE user_id = ?').run(row.user_id);
    consumed = true;
  });

  tx();

  if (!consumed) {
    return { ok: false, reason: 'used' };
  }

  return { ok: true, userId: row.user_id };
}

// ==========================================
// User-Specific Data Storage (SQLite)
// ==========================================

function safeParseJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function getUserData(userId: string): UserDataPayload {
  const user = findUserById(userId);
  const row = db
    .prepare(
      'SELECT profile_json, wardrobe_json, saved_looks_json, history_looks_json FROM user_data WHERE user_id = ? LIMIT 1'
    )
    .get(userId) as
    | {
        profile_json: string;
        wardrobe_json: string;
        saved_looks_json: string;
        history_looks_json: string;
      }
    | undefined;

  if (row) {
    const profile = safeParseJson<any>(row.profile_json, null);
    const wardrobe = safeParseJson<any[]>(row.wardrobe_json, []);
    const savedLooks = safeParseJson<any[]>(row.saved_looks_json, []);
    const historyLooks = safeParseJson<any[]>(row.history_looks_json, []);

    const normalizedProfile = profile && typeof profile === 'object' ? { ...profile } : {
      name: user ? user.name : '',
      gender: '',
      bodyType: '',
      skinTone: '',
      undertone: '',
      favoriteColors: [],
      preferredStyles: [],
      heightNotes: '',
      heightFit: '',
    };

    if (user && (normalizedProfile.name === 'Alex Morgan' || !normalizedProfile.name)) {
      normalizedProfile.name = user.name;
    }

    if (
      normalizedProfile.gender === "Women's & Unisex" &&
      normalizedProfile.skinTone === 'Warm Olive / Golden Tan'
    ) {
      normalizedProfile.gender = '';
      normalizedProfile.bodyType = '';
      normalizedProfile.skinTone = '';
      normalizedProfile.undertone = '';
      normalizedProfile.favoriteColors = [];
      normalizedProfile.preferredStyles = [];
      normalizedProfile.heightNotes = '';
      normalizedProfile.heightFit = '';
    }

    return {
      profile: normalizedProfile,
      wardrobe: Array.isArray(wardrobe) ? wardrobe : [],
      savedLooks: Array.isArray(savedLooks)
        ? savedLooks.filter((look: any) => !look?.id?.startsWith('saved-'))
        : [],
      historyLooks: Array.isArray(historyLooks)
        ? historyLooks.filter((look: any) => !look?.id?.startsWith('saved-'))
        : [],
    };
  }

  const defaultPayload: UserDataPayload = {
    profile: {
      name: user ? user.name : '',
      gender: '',
      bodyType: '',
      skinTone: '',
      undertone: '',
      favoriteColors: [],
      preferredStyles: [],
      heightNotes: '',
      heightFit: '',
    },
    wardrobe: [],
    savedLooks: [],
    historyLooks: [],
  };

  if (user) {
    saveUserData(userId, defaultPayload);
  }

  return defaultPayload;
}

export function saveUserData(userId: string, data: UserDataPayload): void {
  const existingRow = db
    .prepare(
      'SELECT profile_json, wardrobe_json, saved_looks_json, history_looks_json FROM user_data WHERE user_id = ? LIMIT 1'
    )
    .get(userId) as
    | {
        profile_json: string;
        wardrobe_json: string;
        saved_looks_json: string;
        history_looks_json: string;
      }
    | undefined;

  const nextProfileJson =
    data.profile !== undefined
      ? JSON.stringify(data.profile)
      : existingRow?.profile_json || '{}';
  const nextWardrobeJson =
    data.wardrobe !== undefined
      ? JSON.stringify(data.wardrobe)
      : existingRow?.wardrobe_json || '[]';
  const nextSavedLooksJson =
    data.savedLooks !== undefined
      ? JSON.stringify(data.savedLooks)
      : existingRow?.saved_looks_json || '[]';
  const nextHistoryLooksJson =
    data.historyLooks !== undefined
      ? JSON.stringify(data.historyLooks)
      : existingRow?.history_looks_json || '[]';

  db.prepare(
    `INSERT INTO user_data (
      user_id, profile_json, wardrobe_json, saved_looks_json, history_looks_json, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(user_id) DO UPDATE SET
      profile_json = excluded.profile_json,
      wardrobe_json = excluded.wardrobe_json,
      saved_looks_json = excluded.saved_looks_json,
      history_looks_json = excluded.history_looks_json,
      updated_at = excluded.updated_at`
  ).run(
    userId,
    nextProfileJson,
    nextWardrobeJson,
    nextSavedLooksJson,
    nextHistoryLooksJson,
    new Date().toISOString()
  );
}

export function closeDatabase(): void {
  db.close();
}
