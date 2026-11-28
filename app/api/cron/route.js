import { json } from '@/lib/api';
import { col, isDemo } from '@/lib/db';
import { runRecurring } from '@/lib/autopay';
import { todayISO } from '@/lib/dates';
export const runtime = 'nodejs'; export const dynamic = 'force-dynamic'; export const maxDuration = 60;
// Daily Vercel cron: posts due autopays for every user even if they never open the app.
export async function GET(req) {
  const s = process.env.CRON_SECRET;
  if (s && req.headers.get('authorization') !== `Bearer ${s}`) return json({ error: 'Unauthorized' }, 401);
  if (isDemo) return json({ skipped: 'no database configured' });
  const users = await (await col('users')).find({}).toArray();
  let created = 0;
  for (const u of users) created += await runRecurring(u._id, todayISO());
  return json({ users: users.length, created });
}
