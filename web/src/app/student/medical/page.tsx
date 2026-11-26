'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

type RecordRow = {
  id: string;
  recordedAt: string;
  answersJson: Record<string, string>;
  template: { name: string };
};

export default function StudentMedicalPage() {
  const [records, setRecords] = useState<RecordRow[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    void api<RecordRow[]>('/medical/records')
      .then(setRecords)
      .catch((e) => setError(String(e)));
  }, []);

  return (
    <div>
      <section className="hero-panel">
        <h1>My medical history</h1>
        <p>Records filled by your instructor over time.</p>
      </section>
      {error ? <div className="error panel">{error}</div> : null}
      {records.map((r) => (
        <div key={r.id} className="panel">
          <h2>{r.template.name}</h2>
          <p className="muted">
            {new Date(r.recordedAt).toLocaleString('pt-BR')}
          </p>
          <ul>
            {Object.entries(r.answersJson).map(([k, v]) => (
              <li key={k}>
                <strong>{k}:</strong> {String(v)}
              </li>
            ))}
          </ul>
        </div>
      ))}
      {!records.length && !error ? (
        <p className="muted">No medical records yet.</p>
      ) : null}
    </div>
  );
}
