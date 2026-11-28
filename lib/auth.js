import { SignJWT, jwtVerify } from 'jose';
import crypto from 'crypto';
import { col } from './db';
const secret = new TextEncoder().encode(process.env.AUTH_SECRET || 'dev-only-secret-set-AUTH_SECRET-in-production');
export const COOKIE = 'ss_token';
export const signToken = (sub, exp = '30d', kind = 'session') => new SignJWT({ kind }).setSubject(sub).setIssuedAt().setExpirationTime(exp).setProtectedHeader({ alg: 'HS256' }).sign(secret);
export async function getUser(req) {
  const token = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '') || req.cookies.get(COOKIE)?.value;
  if (!token) return null;
  try { const { payload } = await jwtVerify(token, secret); return await (await col('users')).findOne({ _id: payload.sub }); } catch { return null; }
}
export const publicUser = (u) => { const { passwordHash, ...rest } = u; return rest; };
export const cookieOpts = { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 60 * 60 * 24 * 30 };
// Deterministic, per-user identifiers used on statements.
export function identifiers(id) {
  const h = crypto.createHash('sha256').update(id).digest('hex');
  const digits = BigInt('0x' + h.slice(0, 15)).toString().padStart(14, '0');
  return { accountNo: '5' + digits.slice(0, 11), customerId: 'SS' + digits.slice(-8) };
}
