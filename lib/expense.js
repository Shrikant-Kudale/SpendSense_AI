import { HttpError } from './api';
import { guessCategory, CATEGORIES } from './constants';
import { isISO, todayISO } from './dates';
import { computeSplit } from './split';
import { uid } from './db';

const clean = (s, n = 200) => String(s ?? '').trim().slice(0, n);
/** Validate + normalise an expense payload. `people` = user's people docs (for name lookup). */
export function buildExpense(body, people, userId, existing) {
  const type = body.type === 'income' ? 'income' : 'expense';
  const amount = Math.round(Number(body.amount) * 100) / 100;
  if (!(amount > 0) || amount > 1e9) throw new HttpError('Enter an amount greater than zero');
  const description = clean(body.description, 120) || (type === 'income' ? 'Income' : 'Expense');
  const category = CATEGORIES.some((c) => c.name === body.category) ? body.category : guessCategory(description, type);
  const date = isISO(body.date) ? body.date : todayISO();
  const doc = {
    ...(existing || { _id: uid(), createdAt: new Date().toISOString(), source: clean(body.source, 20) || 'manual' }),
    userId, type, amount, description, category, date,
    method: clean(body.method, 30) || 'Other', notes: clean(body.notes, 300),
    participants: null, splitMode: null, paidBy: 'me', myShare: null,
  };
  if (type === 'expense' && body.split?.participants?.length) {
    const byId = Object.fromEntries(people.map((p) => [p._id, p]));
    const parts = body.split.participants.map((p) => {
      if (p.personId === 'me') return { personId: 'me', name: 'You', value: p.value };
      if (p.personId === 'guest') return { personId: 'guest', name: clean(p.name, 40) || 'Guest', value: p.value };
      if (!byId[p.personId]) throw new HttpError('Unknown person in split');
      return { personId: p.personId, name: byId[p.personId].name, value: p.value };
    });
    const res = computeSplit(amount, body.split.mode, parts);
    if (!res.ok) throw new HttpError(res.error);
    doc.participants = res.participants.map(({ personId, name, value, amount: a }) => ({ personId, name, value: Number(value) || 0, amount: a }));
    doc.splitMode = body.split.mode;
    const paidBy = body.split.paidBy;
    doc.paidBy = paidBy && paidBy !== 'me' && byId[paidBy] ? paidBy : 'me';
    doc.myShare = doc.participants.find((p) => p.personId === 'me')?.amount ?? 0;
  }
  return doc;
}
