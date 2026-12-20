import crypto from 'node:crypto';
import { promisify } from 'node:util';
import { readJson, updateJson } from './storage.js';

const scrypt = promisify(crypto.scrypt);
const COOKIE = 'infocorp_session';
const SESSION_DAYS = 30;
const SESSION_MS = SESSION_DAYS * 24 * 60 * 60 * 1000;

export async function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = await scrypt(password, salt, 64);
  return `${salt}:${derived.toString('hex')}`;
}

export async function verifyPassword(password, storedHash = '') {
  // Для невідомого логіна теж рахуємо хеш, щоб час відповіді не видавав, чи існує акаунт.
  const [salt, keyHex] = storedHash.includes(':') ? storedHash.split(':') : ['none', '00'.repeat(64)];
  const derived = await scrypt(password, salt, 64);
  const expected = Buffer.from(keyHex, 'hex');
  return expected.length === derived.length && crypto.timingSafeEqual(expected, derived);
}

/** У файлі сесій лежить лише хеш токена, а не сам токен. */
const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

export function publicUser(user) {
  return { id: user.id, username: user.username, email: user.email, createdAt: user.createdAt };
}

export function validateRegistration(body = {}) {
  const username = String(body.username ?? '').trim();
  const email = String(body.email ?? '').trim().toLowerCase();
  const password = String(body.password ?? '');
  const fields = {};
  if (!/^[\p{L}\p{N}_-]{3,24}$/u.test(username)) {
    fields.username = 'Від 3 до 24 символів: літери, цифри, дефіс або підкреслення.';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 120) {
    fields.email = 'Введи адресу у форматі name@example.com.';
  }
  if (password.length < 8 || password.length > 128) fields.password = 'Від 8 до 128 символів.';
  return { fields, valid: Object.keys(fields).length === 0, username, email, password };
}

function readToken(req) {
  const found = (req.headers.cookie || '')
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${COOKIE}=`));
  return found ? found.slice(COOKIE.length + 1) : '';
}

export async function startSession(req, res, userId) {
  const token = crypto.randomBytes(32).toString('hex');
  const now = Date.now();
  await updateJson('sessions.json', (sessions) => {
    const alive = sessions.filter((s) => s.expiresAt > now);
    sessions.splice(0, sessions.length, ...alive, {
      tokenHash: hashToken(token),
      userId,
      expiresAt: now + SESSION_MS,
    });
  });
  res.cookie(COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: req.secure,
    maxAge: SESSION_MS,
    path: '/',
  });
}

export async function endSession(req, res) {
  const token = readToken(req);
  if (token) {
    const hash = hashToken(token);
    await updateJson('sessions.json', (sessions) => {
      const rest = sessions.filter((s) => s.tokenHash !== hash);
      sessions.splice(0, sessions.length, ...rest);
    });
  }
  res.clearCookie(COOKIE, { path: '/' });
}

/** Додає req.user, якщо сесія дійсна. */
export async function loadUser(req, _res, next) {
  try {
    const token = readToken(req);
    if (!token) return next();
    const hash = hashToken(token);
    const [sessions, users] = await Promise.all([readJson('sessions.json'), readJson('users.json')]);
    const session = sessions.find((s) => s.tokenHash === hash && s.expiresAt > Date.now());
    req.user = session ? users.find((u) => u.id === session.userId) : undefined;
    return next();
  } catch (err) {
    return next(err);
  }
}

export function requireUser(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Увійди в акаунт, щоб зберегти це.' });
  return next();
}

/** Не більше 10 невдалих входів за 15 хвилин з однієї адреси. */
const attempts = new Map();
const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILS = 10;

export function tooManyAttempts(key) {
  const recent = (attempts.get(key) || []).filter((t) => t > Date.now() - WINDOW_MS);
  if (recent.length) attempts.set(key, recent);
  else attempts.delete(key);
  return recent.length >= MAX_FAILS;
}
export function recordFailure(key) {
  attempts.set(key, [...(attempts.get(key) || []), Date.now()]);
}
