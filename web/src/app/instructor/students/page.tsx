'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';

type Student = {
  id: string;
  name: string;
  cpf: string;
  phone: string;
  pricingType: string;
  pricingValue: string | number;
  trainingLocation: string;
};

export default function StudentsPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [error, setError] = useState('');

  async function load() {
    setStudents(await api<Student[]>('/students'));
  }

  useEffect(() => {
    void load().catch((e) => setError(String(e)));
  }, []);

  async function onDelete(id: string) {
    if (!confirm('Delete this student?')) return;
    await api(`/students/${id}`, { method: 'DELETE' });
    await load();
  }

  return (
    <div>
      <section className="hero-panel">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <div>
            <h1>Students</h1>
            <p>Roster for your studio. Open a profile for programs, medical, and Gain Control.</p>
          </div>
          <Link className="btn" href="/instructor/students/new">
            New student
          </Link>
        </div>
      </section>

      {error ? <div className="error panel">{error}</div> : null}

      <div className="panel">
        <h2>Roster</h2>
        <table className="table">
          <thead>
            <tr>
              <th>Name</th>
              <th>CPF</th>
              <th>Pricing</th>
              <th>Location</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {students.map((s) => (
              <tr key={s.id}>
                <td>
                  <Link href={`/instructor/students/${s.id}`}>
                    <strong>{s.name}</strong>
                  </Link>
                </td>
                <td>{s.cpf}</td>
                <td>
                  {s.pricingType} · {String(s.pricingValue)}
                </td>
                <td>{s.trainingLocation}</td>
                <td className="row">
                  <Link className="btn ghost" href={`/instructor/students/${s.id}`}>
                    Profile
                  </Link>
                  <Link
                    className="btn ghost"
                    href={`/instructor/students/${s.id}/pricing`}
                  >
                    Pricing
                  </Link>
                  <button
                    type="button"
                    className="ghost"
                    onClick={() => void onDelete(s.id)}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
