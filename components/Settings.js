'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from './DataProvider';
import { Field, Icon } from './ui';
import { api } from '@/lib/client';
import { CURRENCIES } from '@/lib/constants';

export default function Settings() {
  const { user, theme, setTheme, reload, toast, demoMode, expenses } = useApp();
  const router = useRouter();
  const [f, setF] = useState({ name: user.name, currency: user.currency || 'INR', openingBalance: user.openingBalance || 0 });
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });
  const [token, setToken] = useState(''); const [busy, setBusy] = useState('');
  const run = async (key, fn) => { setBusy(key); try { await fn(); } catch (e) { toast(e.message, 'err'); } finally { setBusy(''); } };
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  return (
    <div className="gap">
      <div className="top" style={{ marginBottom: 0 }}><div><h1>Settings</h1><div className="muted">{user.email} · Customer ID {user.customerId}</div></div></div>
      {demoMode && <div className="card" style={{ borderColor: 'var(--warn)' }}><b>Preview mode:</b> no database is connected, so data resets when the server restarts. Set <code>MONGODB_URI</code> to keep your data.</div>}
      <div className="grid g2">
        <div className="card gap"><h2>Profile</h2>
          <Field label="Name"><input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
          <div className="grid g2"><Field label="Currency"><select className="select" value={f.currency} onChange={(e) => setF({ ...f, currency: e.target.value })}>{CURRENCIES.map((c) => <option key={c.code} value={c.code}>{c.code} ({c.symbol})</option>)}</select></Field><Field label="Opening balance" hint="Used on statements"><input className="input" type="number" step="0.01" value={f.openingBalance} onChange={(e) => setF({ ...f, openingBalance: e.target.value })} /></Field></div>
          <div><button className="btn primary" disabled={busy === 'p'} onClick={() => run('p', async () => { await api('/api/profile', { method: 'PUT', body: { ...f, openingBalance: Number(f.openingBalance) || 0 } }); await reload(); toast('Profile saved'); })}>Save profile</button></div>
        </div>
        <div className="card gap"><h2>Appearance</h2>
          <div className="row">{[['light', 'sun', 'Light'], ['dark', 'moon', 'Dark']].map(([v, i, l]) => <button key={v} className={`btn ${theme === v ? 'primary' : ''}`} onClick={() => setTheme(v)}><Icon n={i} size={16} /> {l}</button>)}</div>
          <h2 style={{ marginTop: 8 }}>Change password</h2>
          <div className="grid g2"><Field label="Current"><input className="input" type="password" autoComplete="current-password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} /></Field><Field label="New (8+ characters)"><input className="input" type="password" autoComplete="new-password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} /></Field></div>
          <div><button className="btn" disabled={busy === 'pw' || !pw.newPassword} onClick={() => run('pw', async () => { await api('/api/profile', { method: 'PUT', body: pw }); setPw({ currentPassword: '', newPassword: '' }); toast('Password updated'); })}>Update password</button></div>
        </div>
      </div>
      <div className="card gap"><h2>Phone & automation (Android app)</h2>
        <p className="muted small" style={{ margin: 0 }}>The Android app signs in with a device token and posts bank SMS / notification text to <code>/api/ingest</code>; credits and debits are logged automatically.</p>
        <div className="row wrap"><button className="btn" disabled={busy === 't'} onClick={() => run('t', async () => setToken((await api('/api/auth/device-token', { method: 'POST' })).token))}>Generate device token</button></div>
        {token && <><textarea className="input" readOnly rows={3} value={token} onFocus={(e) => e.target.select()} style={{ fontFamily: 'monospace', fontSize: 12 }} /><pre className="small" style={{ margin: 0, overflow: 'auto', background: 'var(--surface2)', padding: 12, borderRadius: 10 }}>{`curl -X POST ${origin}/api/ingest \\\n  -H "Authorization: Bearer <token>" -H "Content-Type: application/json" \\\n  -d '{"text":"Rs.2,000 debited from A/c XX1234 to SWIGGY via UPI"}'`}</pre><div className="tiny muted">Treat this token like a password. It is valid for one year.</div></>}
      </div>
      <div className="card gap"><h2>Your data</h2>
        <div className="row wrap"><a className="btn" href="/api/export?format=csv"><Icon n="down" size={16} /> Export CSV</a><a className="btn" href="/api/export?format=json"><Icon n="down" size={16} /> Export everything (JSON)</a>
          <button className="btn" disabled={busy === 's'} onClick={() => run('s', async () => { const r = await api('/api/seed', { method: 'POST' }); await reload(); toast(`Loaded ${r.transactions} sample transactions`); })}>Load sample data</button></div>
        <div className="tiny muted">{expenses.length} transactions stored.</div>
      </div>
      <div className="card gap"><h2>Account</h2>
        <div className="row wrap"><button className="btn" onClick={() => run('o', async () => { await api('/api/auth/logout', { method: 'POST' }); router.replace('/login'); })}><Icon n="out" size={16} /> Sign out</button>
          <button className="btn danger" onClick={() => confirm('Delete ALL transactions, people, budgets and autopays? This cannot be undone.') && run('d', async () => { await api('/api/profile?what=data', { method: 'DELETE' }); await reload(); toast('All data deleted'); })}>Delete all data</button>
          <button className="btn danger" onClick={() => confirm('Permanently delete your account and everything in it?') && run('a', async () => { await api('/api/profile?what=account', { method: 'DELETE' }); router.replace('/login'); })}>Delete account</button></div>
      </div>
    </div>
  );
}
