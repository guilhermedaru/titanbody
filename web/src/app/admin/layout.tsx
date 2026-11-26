'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ReactNode, useEffect, useState } from 'react';
import { getSession, setSession } from '@/lib/api';

export default function AdminLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const s = getSession();
    if (!s || s.user.role !== 'root') {
      router.replace('/');
      return;
    }
    setReady(true);
  }, [router]);

  if (!ready) {
    return (
      <div className="main">
        <p className="muted">Loading admin…</p>
      </div>
    );
  }

  return (
    <div className="shell">
      <header className="topbar">
        <div className="brand">
          Titan<span>body</span> Admin
        </div>
        <nav className="nav">
          <Link href="/admin">Instructors</Link>
          <button
            type="button"
            className="ghost"
            onClick={() => {
              setSession(null);
              router.replace('/');
            }}
          >
            Sign out
          </button>
        </nav>
      </header>
      <main className="main">{children}</main>
    </div>
  );
}
