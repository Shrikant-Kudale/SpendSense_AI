'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/client';

export default function Login() {
  const router = useRouter();
  const [mode, setMode] = useState('login'); const [f, setF] = useState({ name: '', email: '', password: '' });
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault(); setErr(''); setBusy(true);
    try { await api(`/api/auth/${mode === 'login' ? 'login' : 'register'}`, { method: 'POST', body: f }); router.replace('/'); router.refresh(); }
    catch (er) { setErr(er.message); setBusy(false); }
  }
  const isNew = mode === 'register';
  return (
    <div className="login">
      <div className="art">
        <div style={{ fontFamily: 'var(--display)', fontWeight: 700, fontSize: 22 }}>SpendSense AI</div>
        <div><h1 style={{ fontSize: 40, maxWidth: 440 }}>Know where every rupee went — and where it’s headed.</h1>
          <p style={{ opacity: .85, maxWidth: 430, fontSize: 16 }}>Log spending in plain English, split bills with family and friends, schedule autopays, and ask questions like “what was my last month spend?”</p></div>
        <div style={{ opacity: .7, fontSize: 13 }}>Random-forest forecasts · AI statements · Works on web and Android</div>
      </div>
      <div className="form"><form className="box" onSubmit={submit}>
        <div><h1>{isNew ? 'Create your account' : 'Welcome back'}</h1><div className="muted">{isNew ? 'Takes less than a minute.' : 'Sign in to continue.'}</div></div>
        {isNew && <label className="field"><span>Name</span><input className="input" autoComplete="name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required /></label>}
        <label className="field"><span>Email</span><input className="input" type="email" autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} required /></label>
        <label className="field"><span>Password{isNew && ' (8+ characters)'}</span><input className="input" type="password" autoComplete={isNew ? 'new-password' : 'current-password'} minLength={isNew ? 8 : undefined} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} required /></label>
        {err && <div className="small neg" role="alert">{err}</div>}
        <button className="btn primary" disabled={busy}>{busy ? 'Please wait…' : isNew ? 'Create account' : 'Sign in'}</button>
        <button type="button" className="btn ghost" onClick={() => { setMode(isNew ? 'login' : 'register'); setErr(''); }}>{isNew ? 'I already have an account' : 'New here? Create an account'}</button>
      </form></div>
    </div>
  );
}
