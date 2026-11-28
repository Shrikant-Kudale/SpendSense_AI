import bcrypt from 'bcryptjs';
import { NextResponse } from 'next/server';
import { route, readBody, HttpError } from '@/lib/api';
import { col } from '@/lib/db';
import { signToken, publicUser, COOKIE, cookieOpts } from '@/lib/auth';
export const runtime = 'nodejs'; export const dynamic = 'force-dynamic';
export const POST = route(async ({ req }) => {
  const b = await readBody(req);
  const user = await (await col('users')).findOne({ email: String(b.email || '').trim().toLowerCase() });
  if (!user || !(await bcrypt.compare(String(b.password || ''), user.passwordHash))) throw new HttpError('Email or password is incorrect', 401);
  const token = await signToken(user._id);
  const res = NextResponse.json({ user: publicUser(user), token });
  res.cookies.set(COOKIE, token, cookieOpts);
  return res;
}, { auth: false });
