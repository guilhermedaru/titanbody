'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

type InstructorRow = {
  id: string;
  active: boolean;
  user: { email: string; name: string; active: boolean };
  entitlements: { module: string; active: boolean }[];
  _count: { students: number };
};

export default function AdminInstructorsPage() {
  const [rows, setRows] = useState<InstructorRow[]>([]);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');

  async function load() {
    setRows(await api<InstructorRow[]>('/admin/instructors'));
  }

  useEffect(() => {
    void load().catch((e) => setError(String(e)));
  }, []);

  async function setActive(id: string, active: boolean) {
    setError('');
    setOk('');
    try {
      await api(`/admin/instructors/${id}/active`, {
        method: 'PATCH',
        body: JSON.stringify({ active }),
      });
      setOk(active ? 'Instructor activated.' : 'Instructor deactivated.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed');
    }
  }

  return (
    <div>
      <section className="hero-panel">
        <h1>Root · Instructors</h1>
        <p>Activate or deactivate instructor tenants.</p>
      </section>
      {error ? <div className="error panel">{error}</div> : null}
      {ok ? <div className="success panel">{ok}</div> : null}
      <div className="panel">
        <table className="table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Students</th>
              <th>Modules</th>
              <th>Status</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>{r.user.name}</td>
                <td>{r.user.email}</td>
                <td>{r._count.students}</td>
                <td>
                  {r.entitlements
                    .filter((e) => e.active)
                    .map((e) => e.module)
                    .join(', ') || '—'}
                </td>
                <td>{r.active ? 'Active' : 'Inactive'}</td>
                <td>
                  <button
                    type="button"
                    className={r.active ? 'ghost' : 'secondary'}
                    onClick={() => void setActive(r.id, !r.active)}
                  >
                    {r.active ? 'Deactivate' : 'Activate'}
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
