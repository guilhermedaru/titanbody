'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

type ModuleInfo = {
  key: 'basic' | 'gain_control';
  name: string;
  description: string;
};

export default function HotpageSignup() {
  const router = useRouter();
  const [modules, setModules] = useState<ModuleInfo[]>([]);
  const [selected, setSelected] = useState<string[]>(['basic', 'gain_control']);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    void fetch(`${API_URL}/commercial/modules`)
      .then((r) => r.json())
      .then((d) => setModules(d.modules ?? []))
      .catch((e) => setError(String(e)));
  }, []);

  function toggle(key: string) {
    if (key === 'basic') return;
    setSelected((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    );
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    setOk('');
    try {
      const res = await fetch(`${API_URL}/commercial/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          password,
          modules: selected.includes('basic')
            ? selected
            : ['basic', ...selected],
        }),
      });
      const body = await res.json();
      if (!res.ok) {
        throw new Error(
          typeof body === 'object' ? JSON.stringify(body) : String(body),
        );
      }
      setOk('Account created. Redirecting to sign in…');
      setTimeout(() => router.push('/'), 1200);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Signup failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-wrap">
      <form className="login-card stack" onSubmit={onSubmit} style={{ width: 'min(520px, 100%)' }}>
        <div>
          <div className="brand">
            Titan<span>body</span>
          </div>
          <p>Instructor hotpage — pick modules, then create your studio.</p>
        </div>

        <h2 style={{ marginTop: '0.5rem' }}>1. Modules</h2>
        {modules.map((m) => {
          const checked = selected.includes(m.key) || m.key === 'basic';
          return (
            <label key={m.key} className="row" style={{ alignItems: 'flex-start' }}>
              <input
                type="checkbox"
                checked={checked}
                disabled={m.key === 'basic'}
                onChange={() => toggle(m.key)}
                style={{ marginTop: '0.35rem' }}
              />
              <span>
                <strong>{m.name}</strong>
                {m.key === 'basic' ? ' (required)' : ''}
                <br />
                <span className="muted">{m.description}</span>
              </span>
            </label>
          );
        })}

        <h2>2. Your account</h2>
        <label>
          Name
          <input value={name} onChange={(e) => setName(e.target.value)} required />
        </label>
        <label>
          Email
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </label>
        <label>
          Password
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={8}
            required
          />
        </label>

        {error ? <div className="error">{error}</div> : null}
        {ok ? <div className="success">{ok}</div> : null}

        <button type="submit" disabled={loading}>
          {loading ? 'Creating…' : 'Create instructor account'}
        </button>
        <p className="muted">
          Already have an account? <Link href="/">Sign in</Link>
        </p>
      </form>
    </div>
  );
}
