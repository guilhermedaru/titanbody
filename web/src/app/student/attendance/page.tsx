'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

type CheckIn = {
  id: string;
  checkedInAt: string;
  latitude: number | null;
  longitude: number | null;
  isReposition: boolean;
  missedClass: { missedAt: string } | null;
};

type Missed = {
  id: string;
  missedAt: string;
  repositionAt: string | null;
  repositioned: boolean;
};

export default function StudentAttendancePage() {
  const [checkIns, setCheckIns] = useState<CheckIn[]>([]);
  const [missed, setMissed] = useState<Missed[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    void (async () => {
      const [c, m] = await Promise.all([
        api<CheckIn[]>('/attendance/check-ins'),
        api<Missed[]>('/attendance/missed'),
      ]);
      setCheckIns(c);
      setMissed(m);
    })().catch((e) => setError(String(e)));
  }, []);

  return (
    <div>
      <section className="hero-panel">
        <h1>My attendance</h1>
        <p>Check-ins, missed classes, and repositions.</p>
      </section>

      {error ? <div className="error panel">{error}</div> : null}

      <div className="panel">
        <h2>Check-ins</h2>
        {checkIns.length ? (
          <table className="table">
            <thead>
              <tr>
                <th>When</th>
                <th>Type</th>
                <th>Location</th>
              </tr>
            </thead>
            <tbody>
              {checkIns.map((c) => (
                <tr key={c.id}>
                  <td>{new Date(c.checkedInAt).toLocaleString('pt-BR')}</td>
                  <td>
                    {c.isReposition
                      ? `Reposition${c.missedClass ? ` for ${new Date(c.missedClass.missedAt).toLocaleDateString('pt-BR')}` : ''}`
                      : 'Class'}
                  </td>
                  <td>
                    {c.latitude != null
                      ? `${c.latitude.toFixed(4)}, ${c.longitude?.toFixed(4)}`
                      : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="muted">No check-ins yet.</p>
        )}
      </div>

      <div className="panel">
        <h2>Missed & repositions</h2>
        {missed.length ? (
          <table className="table">
            <thead>
              <tr>
                <th>Missed</th>
                <th>Planned reposition</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {missed.map((m) => (
                <tr key={m.id}>
                  <td>{new Date(m.missedAt).toLocaleString('pt-BR')}</td>
                  <td>
                    {m.repositionAt
                      ? new Date(m.repositionAt).toLocaleString('pt-BR')
                      : '—'}
                  </td>
                  <td>{m.repositioned ? 'Done' : 'Open'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="muted">No missed classes.</p>
        )}
      </div>
    </div>
  );
}
