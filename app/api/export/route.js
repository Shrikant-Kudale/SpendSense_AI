import { route, HttpError } from '@/lib/api';
import { loadAll } from '@/lib/context';
import { isISO } from '@/lib/dates';
import { eff } from '@/lib/stats';
import { NextResponse } from 'next/server';
export const runtime = 'nodejs'; export const dynamic = 'force-dynamic';
const q = (v) => { const s = String(v ?? ''); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
export const GET = route(async ({ req, user }) => {
  const u = new URL(req.url), fmt = u.searchParams.get('format') || 'csv';
  const from = isISO(u.searchParams.get('from')) ? u.searchParams.get('from') : '0000-01-01', to = isISO(u.searchParams.get('to')) ? u.searchParams.get('to') : '9999-12-31';
  const data = await loadAll(user._id);
  const rows = data.expenses.filter((e) => e.date >= from && e.date <= to);
  if (fmt === 'json') {
    return new NextResponse(JSON.stringify({ exportedAt: new Date().toISOString(), user: { name: user.name, email: user.email, currency: user.currency }, people: data.people, recurring: data.recurring, budgets: data.budgets, ledger: data.ledger, transactions: rows }, null, 2), { headers: { 'Content-Type': 'application/json', 'Content-Disposition': 'attachment; filename="spendsense-export.json"' } });
  }
  if (fmt !== 'csv') throw new HttpError('Unsupported format');
  const head = ['Date', 'Type', 'Description', 'Category', 'Method', 'Bill total', 'Your share', 'Split mode', 'Participants', 'Notes'];
  const lines = [head.join(','), ...rows.map((e) => [e.date, e.type, e.description, e.category, e.method, e.amount, eff(e), e.splitMode || '', (e.participants || []).map((p) => `${p.name}:${p.amount}`).join(' | '), e.notes].map(q).join(','))];
  return new NextResponse('\uFEFF' + lines.join('\n'), { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="spendsense-transactions.csv"' } });
});
