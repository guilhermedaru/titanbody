'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api, getSession } from '@/lib/api';

type Student = {
  name: string;
  trainingLocation: string;
  pricingType: string;
};

export default function StudentHome() {
  const [student, setStudent] = useState<Student | null>(null);
  const session = getSession();

  useEffect(() => {
    void (async () => {
      const list = await api<Student[]>('/students');
      setStudent(list[0] ?? null);
    })().catch(console.error);
  }, []);

  return (
    <div>
      <section className="hero-panel">
        <h1>Olá, {session?.user.name ?? 'aluno'}</h1>
        <p>Your training hub — programs, progress, and calm focus.</p>
      </section>
      <div className="panel">
        <h2>Profile</h2>
        {student ? (
          <>
            <p>
              <strong>{student.name}</strong>
            </p>
            <p className="muted">
              Trains at {student.trainingLocation} · plan {student.pricingType}
            </p>
          </>
        ) : (
          <p className="muted">Loading profile…</p>
        )}
        <Link className="btn" href="/student/programs">
          View programs
        </Link>
      </div>
    </div>
  );
}
