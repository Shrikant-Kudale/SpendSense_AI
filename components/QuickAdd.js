'use client';
import { useState } from 'react';
import { Icon } from './ui';
import { api } from '@/lib/client';
import { useApp } from './DataProvider';
import { toISO } from '@/lib/dates';
// Natural-language entry: "Dinner 1200 with Aarav and Meera split equally" -> prefilled, editable form.
export default function QuickAdd({ onEntry }) {
  const { toast } = useApp();
  const [text, setText] = useState(''); const [busy, setBusy] = useState(false);
  async function go(e) {
    e.preventDefault(); if (!text.trim()) return; setBusy(true);
    try { const r = await api('/api/ai/parse-entry', { method: 'POST', body: { text, today: toISO(new Date()) } }); onEntry(r.entry); setText(''); }
    catch (err) { toast(err.message, 'err'); } finally { setBusy(false); }
  }
  return (
    <form onSubmit={go} className="row" style={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 14, padding: 6, boxShadow: 'var(--shadow)' }}>
      <span style={{ paddingLeft: 10, color: 'var(--accent)' }}><Icon n="spark" /></span>
      <input className="input" style={{ border: 0, boxShadow: 'none', background: 'none' }} value={text} onChange={(e) => setText(e.target.value)} placeholder='Tell me what you spent — "Dinner 1200 with Aarav and Meera, split equally"' aria-label="Add a transaction in plain English" />
      <button className="btn primary" disabled={busy || !text.trim()}>{busy ? 'Reading…' : 'Add'}</button>
    </form>
  );
}
