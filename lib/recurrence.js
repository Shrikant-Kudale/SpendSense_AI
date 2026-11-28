import { parseISO, toISO } from './dates';
// Advance a date by one period; monthly/yearly respect the original anchor day (clamped to month length).
export function nextDate(dateStr, freq, anchorDay) {
  const d = parseISO(dateStr);
  if (freq === 'daily') d.setDate(d.getDate() + 1);
  else if (freq === 'weekly') d.setDate(d.getDate() + 7);
  else if (freq === 'yearly') { const y = d.getFullYear() + 1; const last = new Date(y, d.getMonth() + 1, 0).getDate(); return toISO(new Date(y, d.getMonth(), Math.min(anchorDay || d.getDate(), last))); }
  else { const last = new Date(d.getFullYear(), d.getMonth() + 2, 0).getDate(); return toISO(new Date(d.getFullYear(), d.getMonth() + 1, Math.min(anchorDay || d.getDate(), last))); }
  return toISO(d);
}
export function occurrences(rec, from, to, cap = 400) {
  const out = [];
  if (!rec.active) return out;
  let d = rec.nextDate;
  const anchor = parseISO(rec.startDate).getDate();
  let i = 0;
  while (d <= to && i++ < cap) {
    if (rec.endDate && d > rec.endDate) break;
    if (d >= from) out.push(d);
    d = nextDate(d, rec.frequency, anchor);
  }
  return out;
}
