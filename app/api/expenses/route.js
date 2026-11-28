import { route, json, readBody } from '@/lib/api';
import { col } from '@/lib/db';
import { buildExpense } from '@/lib/expense';
export const runtime = 'nodejs'; export const dynamic = 'force-dynamic';
export const POST = route(async ({ req, user }) => {
  const people = await (await col('people')).find({ userId: user._id }).toArray();
  const doc = buildExpense(await readBody(req), people, user._id);
  await (await col('expenses')).insertOne(doc);
  return json(doc, 201);
});
