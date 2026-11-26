'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';

const emptyForm = {
  name: '',
  birthday: '2000-01-01',
  cpf: '',
  pricingType: 'monthly',
  pricingValue: '400',
  phone: '',
  whatsapp: '',
  address: '',
  trainingLocation: '',
};

export default function NewStudentPage() {
  const router = useRouter();
  const [form, setForm] = useState(emptyForm);
  const [creds, setCreds] = useState<{
    email: string;
    temporaryPassword: string;
  } | null>(null);
  const [studentId, setStudentId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function onCreate(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const result = await api<{
        student: { id: string };
        credentials: { email: string; temporaryPassword: string };
      }>('/students', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          pricingValue: Number(form.pricingValue),
        }),
      });
      setCreds(result.credentials);
      setStudentId(result.student.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Create failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <section className="hero-panel">
        <p className="muted">
          <Link href="/instructor/students">← Students</Link>
        </p>
        <h1>New student</h1>
        <p>Create a student account and issue portal credentials.</p>
      </section>

      <div className="panel">
        {creds && studentId ? (
          <div className="stack">
            <div className="success">
              Created. Credentials: {creds.email} / {creds.temporaryPassword}
            </div>
            <div className="row">
              <Link className="btn" href={`/instructor/students/${studentId}`}>
                Open profile
              </Link>
              <Link className="btn ghost" href="/instructor/students">
                Back to roster
              </Link>
            </div>
          </div>
        ) : (
          <form className="stack" onSubmit={onCreate}>
            {(
              [
                ['name', 'Name'],
                ['birthday', 'Birthday', 'date'],
                ['cpf', 'CPF (11 digits)'],
                ['phone', 'Phone'],
                ['whatsapp', 'WhatsApp number (contact)'],
                ['address', 'Address'],
                ['trainingLocation', 'Training location'],
                ['pricingValue', 'Pricing value', 'number'],
              ] as const
            ).map(([key, label, type]) => (
              <label key={key}>
                {label}
                <input
                  type={type ?? 'text'}
                  value={form[key]}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, [key]: e.target.value }))
                  }
                  required
                />
              </label>
            ))}
            <label>
              Pricing type
              <select
                value={form.pricingType}
                onChange={(e) =>
                  setForm((f) => ({ ...f, pricingType: e.target.value }))
                }
              >
                <option value="monthly">Monthly</option>
                <option value="hourly">Hourly</option>
                <option value="hourly_with_reposition">
                  Hourly / monthly with reposition
                </option>
              </select>
            </label>
            {error ? <div className="error">{error}</div> : null}
            <div className="row">
              <button type="submit" disabled={loading}>
                {loading ? 'Creating…' : 'Create student'}
              </button>
              <button
                type="button"
                className="ghost"
                onClick={() => router.push('/instructor/students')}
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
