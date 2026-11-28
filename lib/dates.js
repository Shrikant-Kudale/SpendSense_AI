// All dates are 'YYYY-MM-DD' strings, handled with local components to avoid UTC shifts.
export const pad = (n) => String(n).padStart(2, '0');
export const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseISO = (s) => { const [y, m, d] = String(s).slice(0, 10).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); };
export const isISO = (s) => /^\d{4}-\d{2}-\d{2}$/.test(String(s)) && !isNaN(parseISO(s));
export function todayISO(tz) {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone: tz || process.env.APP_TIMEZONE || 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    return parts;
  } catch { return toISO(new Date()); }
}
export const addDays = (s, n) => { const d = parseISO(s); d.setDate(d.getDate() + n); return toISO(d); };
export const monthKey = (s) => String(s).slice(0, 7);
export const addMonths = (key, n) => { const [y, m] = key.split('-').map(Number); const d = new Date(y, m - 1 + n, 1); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; };
export const monthRange = (key) => { const [y, m] = key.split('-').map(Number); return { from: `${key}-01`, to: toISO(new Date(y, m, 0)) }; };
export const monthLabel = (key) => parseISO(`${key}-01`).toLocaleString('en-US', { month: 'short', year: 'numeric' });
export const daysBetween = (a, b) => Math.round((parseISO(b) - parseISO(a)) / 86400000);
export const fyStart = (s) => { const d = parseISO(s); const y = d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1; return `${y}-04-01`; };
