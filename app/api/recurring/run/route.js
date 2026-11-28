import { route, json, readBody } from '@/lib/api';
import { runRecurring } from '@/lib/autopay';
import { todayISO, isISO } from '@/lib/dates';
export const runtime = 'nodejs'; export const dynamic = 'force-dynamic';
export const POST = route(async ({ req, user }) => {
  let b = {}; try { b = await readBody(req); } catch {}
  const created = await runRecurring(user._id, isISO(b.today) ? b.today : todayISO());
  return json({ created });
});
