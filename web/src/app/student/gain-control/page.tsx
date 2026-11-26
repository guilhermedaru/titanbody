'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

type Measurement = {
  id: string;
  recordedAt: string;
  metricsJson: Record<string, number>;
};
type CompareRow = {
  metric: string;
  from: number | null;
  to: number | null;
  delta: number | null;
};

export default function StudentGainControlPage() {
  const [entitled, setEntitled] = useState(false);
  const [measurements, setMeasurements] = useState<Measurement[]>([]);
  const [rows, setRows] = useState<CompareRow[]>([]);
  const [range, setRange] = useState<{ from: string; to: string } | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    void (async () => {
      const status = await api<{ entitled: boolean }>('/gain-control/status');
      setEntitled(status.entitled);
      if (!status.entitled) return;
      const list = await api<{ measurements: Measurement[] }>(
        '/gain-control/measurements',
      );
      setMeasurements(list.measurements);
      if (list.measurements.length >= 2) {
        const students = await api<{ id: string }[]>('/students');
        const sid = students[0]?.id;
        if (!sid) return;
        const from = list.measurements[list.measurements.length - 1];
        const to = list.measurements[0];
        const cmp = await api<{
          comparison: {
            from: { recordedAt: string };
            to: { recordedAt: string };
            rows: CompareRow[];
          } | null;
        }>(
          `/gain-control/compare?studentId=${sid}&fromId=${from.id}&toId=${to.id}`,
        );
        if (cmp.comparison) {
          setRows(cmp.comparison.rows);
          setRange({
            from: cmp.comparison.from.recordedAt,
            to: cmp.comparison.to.recordedAt,
          });
        }
      }
    })().catch((e) => setError(String(e)));
  }, []);

  if (!entitled) {
    return (
      <div>
        <section className="hero-panel">
          <h1>Gain Control</h1>
          <p>Body measurements and comparison history.</p>
        </section>
        <div className="panel">
          <p className="muted">
            This module is inactive on your instructor’s plan. Measurements stay
            unavailable until Gain Control is enabled.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <section className="hero-panel">
        <h1>My Gain Control</h1>
        <p>Measurement history and period deltas.</p>
      </section>
      {error ? <div className="error panel">{error}</div> : null}

      <div className="panel">
        <h2>History</h2>
        <table className="table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Metrics</th>
            </tr>
          </thead>
          <tbody>
            {measurements.map((m) => (
              <tr key={m.id}>
                <td>{new Date(m.recordedAt).toLocaleDateString('pt-BR')}</td>
                <td>
                  {Object.entries(m.metricsJson)
                    .map(([k, v]) => `${k}: ${v}`)
                    .join(' · ')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!measurements.length ? (
          <p className="muted">No measurements yet.</p>
        ) : null}
      </div>

      {rows.length && range ? (
        <div className="panel">
          <h2>
            Comparison · {new Date(range.from).toLocaleDateString('pt-BR')} →{' '}
            {new Date(range.to).toLocaleDateString('pt-BR')}
          </h2>
          <table className="table">
            <thead>
              <tr>
                <th>Metric</th>
                <th>From</th>
                <th>To</th>
                <th>Delta</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.metric}>
                  <td>{r.metric}</td>
                  <td>{r.from ?? '—'}</td>
                  <td>{r.to ?? '—'}</td>
                  <td>
                    {r.delta == null
                      ? '—'
                      : r.delta > 0
                        ? `+${r.delta.toFixed(1)}`
                        : r.delta.toFixed(1)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}
