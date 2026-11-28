import crypto from 'crypto';
import { route, json, readBody, HttpError } from '@/lib/api';
import { col, uid } from '@/lib/db';
import { parseNotification } from '@/lib/parse';
import { todayISO, isISO } from '@/lib/dates';
export const runtime = 'nodejs'; export const dynamic = 'force-dynamic';
/**
 * POST /api/ingest   Authorization: Bearer <device token>
 * { "text": "Rs.2,000 debited from A/c XX1234 to SWIGGY via UPI", "timestamp": 1730000000000 }
 * Used by the Android app's NotificationListener / SMS receiver to log transactions in real time.
 */
export const POST = route(async ({ req, user }) => {
  const b = await readBody(req);
  const text = String(b.text || '').slice(0, 1000);
  const parsed = parseNotification(text);
  if (!parsed) throw new HttpError('Not a transaction message', 422);
  const ts = Number(b.timestamp) || Date.now();
  const date = isISO(b.date) ? b.date : todayISO();
  // Dedupe: the same alert often arrives as both SMS and push notification.
  const fingerprint = crypto.createHash('sha1').update(`${user._id}|${parsed.type}|${parsed.amount}|${date}|${Math.floor(ts / 120000)}`).digest('hex');
  const c = await col('expenses');
  if (await c.findOne({ userId: user._id, fingerprint })) return json({ duplicate: true });
  const doc = { _id: uid(), userId: user._id, ...parsed, date, participants: null, splitMode: null, paidBy: 'me', myShare: null, source: 'ingest', fingerprint, createdAt: new Date().toISOString() };
  await c.insertOne(doc);
  return json({ created: doc }, 201);
});
