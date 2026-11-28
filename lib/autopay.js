import { col, uid } from './db';
import { nextDate } from './recurrence';
import { parseISO } from './dates';
/** Post every due occurrence of the user's recurring items up to `today`. Idempotent: advances nextDate after each post. */
export async function runRecurring(userId, today) {
  const rc = await col('recurring'), ec = await col('expenses');
  const items = await rc.find({ userId }).toArray();
  let created = 0;
  for (const r of items) {
    if (!r.active || !r.autopay) continue;
    let d = r.nextDate, guard = 0;
    const anchor = parseISO(r.startDate).getDate();
    while (d <= today && guard++ < 120) {
      if (r.endDate && d > r.endDate) break;
      await ec.insertOne({ _id: uid(), userId, type: r.type, amount: r.amount, description: r.title, category: r.category, date: d, method: r.method || 'Bank transfer', notes: `Autopay (${r.frequency})`, participants: null, splitMode: null, paidBy: 'me', myShare: null, source: 'recurring', recurringId: r._id, createdAt: new Date().toISOString() });
      created++;
      d = nextDate(d, r.frequency, anchor);
    }
    if (d !== r.nextDate) await rc.updateOne({ _id: r._id, userId }, { $set: { nextDate: d, lastRun: today } });
  }
  return created;
}
