'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ReactNode, useEffect, useState } from 'react';
import { AuthSession, getSession, setSession } from '@/lib/api';

type Props = {
  area: 'instructor' | 'student';
  children: ReactNode;
};

export function PortalShell({ area, children }: Props) {
  const router = useRouter();
  const [session, setLocal] = useState<AuthSession | null>(null);

  useEffect(() => {
    const s = getSession();
    if (!s) {
      router.replace('/');
      return;
    }
    if (area === 'instructor' && s.user.role === 'student') {
      router.replace('/student');
      return;
    }
    if (area === 'student' && s.user.role !== 'student') {
      router.replace('/instructor');
      return;
    }
    setLocal(s);
  }, [area, router]);

  function logout() {
    setSession(null);
    router.replace('/');
  }

  if (!session) {
    return (
      <div className="main">
        <p className="muted">Loading session…</p>
      </div>
    );
  }

  const links =
    area === 'instructor'
      ? [
          { href: '/instructor', label: 'Overview' },
          { href: '/instructor/students', label: 'Students' },
          { href: '/instructor/attendance', label: 'Attendance' },
          { href: '/instructor/medical', label: 'Medical' },
          { href: '/instructor/gain-control', label: 'Gain Control' },
          { href: '/instructor/plan', label: 'Plan' },
          { href: '/instructor/exercises', label: 'Exercises' },
          { href: '/instructor/programs', label: 'Programs' },
        ]
      : [
          { href: '/student', label: 'Home' },
          { href: '/student/programs', label: 'My programs' },
          { href: '/student/attendance', label: 'Attendance' },
          { href: '/student/medical', label: 'Medical' },
          { href: '/student/gain-control', label: 'Gain Control' },
        ];

  return (
    <div className="shell">
      <header className="topbar">
        <div className="brand">
          Titan<span>body</span>
        </div>
        <nav className="nav">
          {links.map((l) => (
            <Link key={l.href} href={l.href}>
              {l.label}
            </Link>
          ))}
          <button className="ghost" type="button" onClick={logout}>
            Sign out ({session.user.name})
          </button>
        </nav>
      </header>
      <main className="main">{children}</main>
    </div>
  );
}
