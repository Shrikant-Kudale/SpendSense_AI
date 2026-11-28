import { route, json, readBody, HttpError } from '@/lib/api';
import { col } from '@/lib/db';
import { buildExpense } from '@/lib/expense';
export const runtime = 'nodejs'; export const dynamic = 'force-dynamic';
export const PUT = route(async ({ req, user, params }) => {
  const c = await col('expenses');
  const existing = await c.findOne({ _id: params.id, userId: user._id });
  if (!existing) throw new HttpError('Transaction not found', 404);
  const people = await (await col('people')).find({ userId: user._id }).toArray();
  const doc = buildExpense(await readBody(req), people, user._id, existing);
  await c.updateOne({ _id: params.id, userId: user._id }, { $set: doc });
  return json(doc);
});
export const DELETE = route(async ({ user, params }) => {
  const r = await (await col('expenses')).deleteOne({ _id: params.id, userId: user._id });
  if (!r.deletedCount) throw new HttpError('Transaction not found', 404);
  return json({ ok: true });
});
