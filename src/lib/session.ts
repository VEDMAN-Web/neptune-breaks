/** Sign-in and session logic with no Next.js imports, so the Node server can use it too. */
import { createHash, randomBytes, randomInt } from 'node:crypto';
import { ObjectId } from 'mongodb';
import { cols, rules, type User } from './db';

export const SESSION_COOKIE = 'nb_session';
const SESSION_DAYS = 30;
const CODE_MINUTES = 10;
const MAX_TRIES = 5;

const sha = (s: string) => createHash('sha256').update(s).digest('hex');
export const normEmail = (e: string) => e.trim().toLowerCase();

/** Creates a 6-digit code and sends it. Without an email service it goes to the server log. */
export async function sendCode(email: string): Promise<void> {
  const c = await cols();
  const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
  await c.codes.deleteMany({ email });
  await c.codes.insertOne({ email, hash: sha(email + ':' + code), expiresAt: new Date(Date.now() + CODE_MINUTES * 60_000), tries: 0 });
  await deliver(email, `Your Neptune Breaks code is ${code}`, `Your sign-in code is ${code}. It works for ${CODE_MINUTES} minutes.`);
}

async function deliver(to: string, subject: string, text: string) {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.log(`[email → ${to}] ${subject}`);
    return;
  }
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: process.env.EMAIL_FROM, to, subject, text }),
  });
  if (!r.ok) throw new Error('Email could not be sent');
}

export type VerifyResult = { ok: true; user: User; isNew: boolean } | { ok: false; message: string };

export async function verifyCode(email: string, code: string): Promise<VerifyResult> {
  const c = await cols();
  const row = await c.codes.findOne({ email });
  if (!row || row.expiresAt < new Date()) return { ok: false, message: 'That code has expired. Send a new one.' };
  if (row.tries >= MAX_TRIES) return { ok: false, message: 'Too many tries. Send a new code.' };
  if (row.hash !== sha(email + ':' + code.trim())) {
    await c.codes.updateOne({ _id: row._id }, { $inc: { tries: 1 } });
    return { ok: false, message: 'That code is not right. Check the email and try again.' };
  }
  await c.codes.deleteMany({ email });
  let user = await c.users.findOne({ email });
  let isNew = false;
  if (!user) {
    const r = await rules();
    user = {
      _id: new ObjectId(), email, username: null, dob: null, agreedAt: null, role: 'buyer', sellerId: null, card: null,
      spendLimitCents: r.newAccountLimitCents, reminders: [], stars: {}, createdAt: new Date(),
    };
    await c.users.insertOne(user);
    isNew = true;
  }
  return { ok: true, user, isNew };
}

export async function createSession(userId: ObjectId): Promise<string> {
  const c = await cols();
  const token = randomBytes(32).toString('base64url');
  await c.sessions.insertOne({ _id: sha(token), userId, expiresAt: new Date(Date.now() + SESSION_DAYS * 86_400_000) });
  return token;
}

export const sessionCookie = (token: string) => ({
  name: SESSION_COOKIE, value: token, httpOnly: true, sameSite: 'lax' as const, path: '/',
  secure: process.env.NODE_ENV === 'production', maxAge: SESSION_DAYS * 86_400,
});

export async function userFromToken(token: string | undefined | null): Promise<User | null> {
  if (!token) return null;
  const c = await cols();
  const s = await c.sessions.findOne({ _id: sha(token) });
  if (!s || s.expiresAt < new Date()) return null;
  return c.users.findOne({ _id: s.userId });
}

export async function endSession(token: string | undefined) {
  if (!token) return;
  const c = await cols();
  await c.sessions.deleteOne({ _id: sha(token) });
}

/** 18+ check from an ISO date (YYYY-MM-DD). */
export function isAdult(dob: string, now = new Date()): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dob);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const birth = new Date(Date.UTC(y, mo - 1, d));
  if (birth.getUTCMonth() !== mo - 1 || birth.getUTCDate() !== d) return false;
  const eighteen = new Date(Date.UTC(y + 18, mo - 1, d));
  return eighteen <= now;
}

/** A user can bid only when they have a name, are 18+, agreed to the rules, and have a card. */
export function readiness(u: User | null) {
  return {
    signedIn: !!u,
    profileDone: !!u?.username && !!u?.dob && !!u?.agreedAt,
    hasCard: !!u?.card,
  };
}
