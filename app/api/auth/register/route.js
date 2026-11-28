import bcrypt from 'bcryptjs';
import { NextResponse } from 'next/server';
import { route, readBody, HttpError } from '@/lib/api';
import { col, uid } from '@/lib/db';
import { signToken, publicUser, COOKIE, cookieOpts, identifiers } from '@/lib/auth';
export const runtime = 'nodejs'; export const dynamic = 'force-dynamic';
export const POST = route(async ({ req }) => {
  const b = await readBody(req);
  const name = String(b.name || '').trim().slice(0, 60), email = String(b.email || '').trim().toLowerCase();
  if (name.length < 2) throw new HttpError('Enter your name');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new HttpError('Enter a valid email address');
  if (String(b.password || '').length < 8) throw new HttpError('Password must be at least 8 characters');
  const users = await col('users');
  if (await users.findOne({ email })) throw new HttpError('An account with this email already exists', 409);
  const _id = uid();
  const user = { _id, name, email, passwordHash: await bcrypt.hash(b.password, 10), currency: 'INR', openingBalance: 0, createdAt: new Date().toISOString(), ...identifiers(_id) };
  try { await users.insertOne(user); } catch (e) { if (e.code === 11000) throw new HttpError('An account with this email already exists', 409); throw e; }
  const token = await signToken(_id);
  const res = NextResponse.json({ user: publicUser(user), token }, { status: 201 });
  res.cookies.set(COOKIE, token, cookieOpts);
  return res;
}, { auth: false });
