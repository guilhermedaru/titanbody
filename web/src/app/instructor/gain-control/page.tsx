'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';

type Student = { id: string; name: string };
type Measurement = {
  id: string;
  recordedAt: string;
  metricsJson: Record<string, number>;
  student?: { name: string };
};
type CompareRow = {
  metric: string;
  from: number | null;
  to: number | null;
  delta: number | null;
};
type CompareResult = {
  entitled: boolean;
  comparison: {
    from: { id: string; recordedAt: string };
    to: { id: string; recordedAt: string };
    rows: CompareRow[];
  } | null;
  message?: string;
};

const METRIC_FIELDS = [
  ['weightKg', 'Weight (kg)'],
  ['chestCm', 'Chest (cm)'],
  ['waistCm', 'Waist (cm)'],
  ['hipsCm', 'Hips (cm)'],
  ['leftArmCm', 'Left arm (cm)'],
  ['rightArmCm', 'Right arm (cm)'],
  ['leftThighCm', 'Left thigh (cm)'],
  ['rightThighCm', 'Right thigh (cm)'],
  ['bodyFatPct', 'Body fat %'],
] as const;

export default function InstructorGainControlPage() {
  const [entitled, setEntitled] = useState(false);
  const [students, setStudents] = useState<Student[]>([]);
  const [studentId, setStudentId] = useState('');
  const [measurements, setMeasurements] = useState<Measurement[]>([]);
  const [fromId, setFromId] = useState('');
  const [toId, setToId] = useState('');
  const [compare, setCompare] = useState<CompareResult['comparison']>(null);
  const [metrics, setMetrics] = useState<Record<string, string>>({
    weightKg: '',
    chestCm: '',
    waistCm: '',
    leftArmCm: '',
    rightArmCm: '',
  });
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');

  async function load(forStudent = studentId) {
    const [status, s] = await Promise.all([
      api<{ entitled: boolean }>('/gain-control/status'),
      api<Student[]>('/students'),
    ]);
    setEntitled(status.entitled);
    setStudents(s);
    const sid = forStudent || s[0]?.id || '';
    if (!forStudent && s[0]) setStudentId(s[0].id);
    if (!status.entitled || !sid) {
      setMeasurements([]);
      return;
    }
    const list = await api<{ entitled: boolean; measurements: Measurement[] }>(
      `/gain-control/measurements?studentId=${sid}`,
    );
    setMeasurements(list.measurements);
    if (list.measurements.length >= 2) {
      // API list is newest-first: initial = last, latest = first
      const initial = list.measurements[list.measurements.length - 1].id;
      const latest = list.measurements[0].id;
      setFromId(initial);
      setToId(latest);
      const res = await api<CompareResult>(
        `/gain-control/compare?studentId=${sid}`,
      );
      setCompare(res.comparison);
    } else {
      setCompare(null);
    }
  }

  useEffect(() => {
    void load().catch((e) => setError(String(e)));
  }, []);

  useEffect(() => {
    if (!studentId || !entitled) return;
    void load(studentId).catch((e) => setError(String(e)));
  }, [studentId]);

  async function toggleModule(active: boolean) {
    setError('');
    setOk('');
    try {
      await api('/entitlements/modules', {
        method: 'PATCH',
        body: JSON.stringify({ module: 'gain_control', active }),
      });
      setOk(active ? 'Gain Control enabled.' : 'Gain Control disabled.');
      await load(studentId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Toggle failed');
    }
  }

  async function onSave(e: FormEvent) {
    e.preventDefault();
    setError('');
    setOk('');
    const payload: Record<string, number> = {};
    for (const [k, v] of Object.entries(metrics)) {
      if (v !== '') payload[k] = Number(v);
    }
    try {
      await api('/gain-control/measurements', {
        method: 'POST',
        body: JSON.stringify({ studentId, metrics: payload }),
      });
      setOk('Measurement saved.');
      await load(studentId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
    }
  }

  async function onCompare(e: FormEvent) {
    e.preventDefault();
    setError('');
    try {
      const qs = new URLSearchParams({
        studentId,
        fromId,
        toId,
      });
      const res = await api<CompareResult>(
        `/gain-control/compare?${qs.toString()}`,
      );
      setCompare(res.comparison);
      if (res.message) setOk(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Compare failed');
    }
  }

  return (
    <div>
      <section className="hero-panel">
        <h1>Gain Control</h1>
        <p>
          Toggle the module and jump into a{' '}
          <Link href="/instructor/students">student profile</Link> for
          per-student history. Default comparison there is initial → latest.
        </p>
      </section>

      <div className="panel row">
        <span className="muted">
          Module: {entitled ? 'active' : 'inactive'}
        </span>
        <button
          type="button"
          className="secondary"
          onClick={() => void toggleModule(!entitled)}
        >
          {entitled ? 'Disable module' : 'Enable module'}
        </button>
      </div>

      {error ? <div className="error panel">{error}</div> : null}
      {ok ? <div className="success panel">{ok}</div> : null}

      {!entitled ? (
        <div className="panel">
          <p className="muted">
            Gain Control is off for this tenant. Enable it to record and compare
            measurements. (Demo: also try coach.basic@titanbody.local — always
            inactive.)
          </p>
        </div>
      ) : (
        <>
          <div className="panel">
            <h2>New measurement</h2>
            <form className="stack" onSubmit={onSave}>
              <label>
                Student
                <select
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                >
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>
              {studentId ? (
                <p className="muted">
                  <Link href={`/instructor/students/${studentId}`}>
                    Open student profile →
                  </Link>
                </p>
              ) : null}
              {METRIC_FIELDS.map(([key, label]) => (
                <label key={key}>
                  {label}
                  <input
                    type="number"
                    step="0.1"
                    value={metrics[key] ?? ''}
                    onChange={(e) =>
                      setMetrics((m) => ({ ...m, [key]: e.target.value }))
                    }
                  />
                </label>
              ))}
              <button type="submit">Save measurement</button>
            </form>
          </div>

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
          </div>

          <div className="panel">
            <h2>Compare periods</h2>
            <p className="muted">
              Defaults to initial measurement → latest. Adjust if needed.
            </p>
            <form className="stack" onSubmit={onCompare}>
              <label>
                From
                <select
                  value={fromId}
                  onChange={(e) => setFromId(e.target.value)}
                >
                  {measurements
                    .slice()
                    .reverse()
                    .map((m) => (
                      <option key={m.id} value={m.id}>
                        {new Date(m.recordedAt).toLocaleDateString('pt-BR')}
                      </option>
                    ))}
                </select>
              </label>
              <label>
                To
                <select value={toId} onChange={(e) => setToId(e.target.value)}>
                  {measurements.map((m) => (
                    <option key={m.id} value={m.id}>
                      {new Date(m.recordedAt).toLocaleDateString('pt-BR')}
                    </option>
                  ))}
                </select>
              </label>
              <button type="submit">Compare</button>
            </form>
            {compare ? (
              <table className="table" style={{ marginTop: '1rem' }}>
                <thead>
                  <tr>
                    <th>Metric</th>
                    <th>
                      From (
                      {new Date(compare.from.recordedAt).toLocaleDateString(
                        'pt-BR',
                      )}
                      )
                    </th>
                    <th>
                      To (
                      {new Date(compare.to.recordedAt).toLocaleDateString(
                        'pt-BR',
                      )}
                      )
                    </th>
                    <th>Delta</th>
                  </tr>
                </thead>
                <tbody>
                  {compare.rows.map((r) => (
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
            ) : null}
          </div>
        </>
      )}
    </div>
  );
}
