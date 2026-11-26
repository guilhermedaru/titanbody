'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { api } from '@/lib/api';

type Student = {
  id: string;
  name: string;
  pricingType: string;
  pricingValue: string | number;
};

type HistoryRow = {
  id: string;
  pricingType: string;
  value: string | number;
  effectiveAt: string;
  note: string | null;
};

export default function StudentPricingPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const [student, setStudent] = useState<Student | null>(null);
  const [history, setHistory] = useState<HistoryRow[]>([]);
  const [pricingType, setPricingType] = useState('monthly');
  const [pricingValue, setPricingValue] = useState('0');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');

  async function load() {
    const [s, h] = await Promise.all([
      api<Student>(`/students/${id}`),
      api<HistoryRow[]>(`/students/${id}/pricing-history`),
    ]);
    setStudent(s);
    setHistory(h);
    setPricingType(s.pricingType);
    setPricingValue(String(s.pricingValue));
  }

  useEffect(() => {
    void load().catch((e) => setError(String(e)));
  }, [id]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setOk('');
    try {
      await api(`/students/${id}/pricing`, {
        method: 'PATCH',
        body: JSON.stringify({
          pricingType,
          pricingValue: Number(pricingValue),
          note: note || undefined,
        }),
      });
      setOk('Pricing updated.');
      setNote('');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed');
    }
  }

  return (
    <div>
      <section className="hero-panel">
        <h1>Pricing — {student?.name ?? '…'}</h1>
        <p>View history and update charge type/value over time.</p>
        <div className="row">
          <Link className="btn ghost" href={`/instructor/students/${id}`}>
            ← Profile
          </Link>
          <Link className="btn ghost" href="/instructor/students">
            Students
          </Link>
        </div>
      </section>

      <div className="panel">
        <h2>Current</h2>
        {student ? (
          <p>
            {student.pricingType} · {String(student.pricingValue)}
          </p>
        ) : (
          <p className="muted">Loading…</p>
        )}
        <form className="stack" onSubmit={onSubmit}>
          <label>
            Pricing type
            <select
              value={pricingType}
              onChange={(e) => setPricingType(e.target.value)}
            >
              <option value="monthly">Monthly</option>
              <option value="hourly">Hourly (given only)</option>
              <option value="hourly_with_reposition">
                Hourly / monthly with reposition
              </option>
            </select>
          </label>
          <label>
            Value
            <input
              type="number"
              min={0}
              step="0.01"
              value={pricingValue}
              onChange={(e) => setPricingValue(e.target.value)}
              required
            />
          </label>
          <label>
            Note
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Optional"
            />
          </label>
          {error ? <div className="error">{error}</div> : null}
          {ok ? <div className="success">{ok}</div> : null}
          <button type="submit">Update pricing</button>
        </form>
      </div>

      <div className="panel">
        <h2>History</h2>
        <table className="table">
          <thead>
            <tr>
              <th>Effective</th>
              <th>Type</th>
              <th>Value</th>
              <th>Note</th>
            </tr>
          </thead>
          <tbody>
            {history.map((h) => (
              <tr key={h.id}>
                <td>{new Date(h.effectiveAt).toLocaleString('pt-BR')}</td>
                <td>{h.pricingType}</td>
                <td>{String(h.value)}</td>
                <td>{h.note ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
