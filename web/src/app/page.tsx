'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getSession, login } from '@/lib/api';

export default function HomePage() {
  const router = useRouter();
  const [email, setEmail] = useState('coach@titanbody.local');
  const [password, setPassword] = useState('Coach123!');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const session = getSession();
    if (!session) return;
    if (session.user.role === 'student') router.replace('/student');
    else if (session.user.role === 'root') router.replace('/admin');
    else router.replace('/instructor');
  }, [router]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const session = await login(email, password);
      if (session.user.role === 'student') router.push('/student');
      else if (session.user.role === 'root') router.push('/admin');
      else router.push('/instructor');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-wrap">
      <form className="login-card stack" onSubmit={onSubmit}>
        <div>
          <div className="brand">
            Titan<span>body</span>
          </div>
          <p>Calm strength for coaches and athletes.</p>
        </div>
        <label>
          Email
          <input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            type="email"
            required
          />
        </label>
        <label>
          Password
          <input
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            type="password"
            required
          />
        </label>
        {error ? <div className="error">{error}</div> : null}
        <button type="submit" disabled={loading}>
          {loading ? 'Signing in…' : 'Sign in'}
        </button>
        <p className="muted">
          Demo: coach@titanbody.local / Coach123! · aluno@titanbody.local /
          Aluno123! · root@titanbody.local / Root123!
        </p>
        <p className="muted">
          New instructor? <Link href="/signup">Subscribe on the hotpage</Link>
        </p>
      </form>
    </div>
  );
}
