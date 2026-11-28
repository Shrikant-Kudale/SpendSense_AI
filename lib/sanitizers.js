import { HttpError } from './api';
import { str, num } from './crud';
import { CATEGORIES, FREQUENCIES } from './constants';
import { isISO, todayISO } from './dates';
import { col } from './db';

export const sanitizePerson = (b) => {
  const name = str(b.name, 40);
  if (!name) throw new HttpError('Enter a name');
  return { name, relation: str(b.relation, 30) || 'Friend', phone: str(b.phone, 20), color: /^#[0-9a-f]{6}$/i.test(b.color) ? b.color : '#6366F1' };
};
export const sanitizeLedger = async (b, user) => {
  const person = await (await col('people')).findOne({ _id: b.personId, userId: user._id });
  if (!person) throw new HttpError('Choose a person');
  return { personId: person._id, direction: b.direction === 'received' ? 'received' : 'given', amount: num(b.amount), note: str(b.note, 120), date: isISO(b.date) ? b.date : todayISO() };
};
export const sanitizeRecurring = (b, _u, existing) => {
  const title = str(b.title, 80); if (!title) throw new HttpError('Enter a title');
  const frequency = FREQUENCIES.includes(b.frequency) ? b.frequency : 'monthly';
  const startDate = isISO(b.startDate) ? b.startDate : todayISO();
  const type = b.type === 'income' ? 'income' : 'expense';
  const out = {
    title, amount: num(b.amount), type, frequency, startDate,
    category: CATEGORIES.some((c) => c.name === b.category) ? b.category : (type === 'income' ? 'Other Income' : 'Other'),
    method: str(b.method, 30) || 'Bank transfer', autopay: b.autopay !== false, active: b.active !== false,
    endDate: isISO(b.endDate) ? b.endDate : null,
  };
  // New schedule (or changed start/frequency) restarts from the start date; otherwise keep the running cursor.
  out.nextDate = existing && existing.startDate === startDate && existing.frequency === frequency ? existing.nextDate : startDate;
  return out;
};
export const sanitizeBudget = async (b, user) => {
  if (!CATEGORIES.some((c) => c.name === b.category && !c.income)) throw new HttpError('Choose a spending category');
  const dup = await (await col('budgets')).findOne({ userId: user._id, category: b.category });
  if (dup) throw new HttpError('A budget for this category already exists — edit it instead', 409);
  return { category: b.category, limit: num(b.limit, 'Budget') };
};
export const sanitizeBudgetUpdate = (b) => ({ limit: num(b.limit, 'Budget') });
