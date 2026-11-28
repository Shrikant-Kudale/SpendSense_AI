import bcrypt from 'bcryptjs';
import { route, json, readBody, HttpError } from '@/lib/api';
import { col } from '@/lib/db';
import { publicUser } from '@/lib/auth';
import { CURRENCIES } from '@/lib/constants';
export const runtime = 'nodejs'; export const dynamic = 'force-dynamic';
export const PUT = route(async ({ req, user }) => {
  const b = await readBody(req), set = {};
  if (b.name !== undefined) { const n = String(b.name).trim().slice(0, 60); if (n.length < 2) throw new HttpError('Enter your name'); set.name = n; }
  if (b.currency !== undefined) { if (!CURRENCIES.some((c) => c.code === b.currency)) throw new HttpError('Unsupported currency'); set.currency = b.currency; }
  if (b.openingBalance !== undefined) { const n = Number(b.openingBalance); if (!isFinite(n)) throw new HttpError('Opening balance must be a number'); set.openingBalance = n; }
  if (b.newPassword) {
    if (String(b.newPassword).length < 8) throw new HttpError('New password must be at least 8 characters');
    if (!(await bcrypt.compare(String(b.currentPassword || ''), user.passwordHash))) throw new HttpError('Current password is incorrect', 403);
    set.passwordHash = await bcrypt.hash(b.newPassword, 10);
  }
  await (await col('users')).updateOne({ _id: user._id }, { $set: set });
  return json(publicUser({ ...user, ...set }));
});
// DELETE /api/profile?what=data  -> wipe all records, keep account.   ?what=account -> delete everything.
export const DELETE = route(async ({ req, user }) => {
  const what = new URL(req.url).searchParams.get('what');
  for (const n of ['expenses', 'people', 'ledger', 'recurring', 'budgets']) await (await col(n)).deleteMany({ userId: user._id });
  if (what === 'account') await (await col('users')).deleteOne({ _id: user._id });
  return json({ ok: true });
});
