'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';

type Student = {
  id: string;
  name: string;
  cpf: string;
  phone: string;
  whatsapp: string;
  pricingType: string;
  pricingValue: string | number;
  trainingLocation: string;
};

type CreateResult = {
  student: Student;
  credentials: { email: string; temporaryPassword: string };
};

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

export default function StudentsPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [creds, setCreds] = useState<CreateResult['credentials'] | null>(null);
  const [error, setError] = useState('');

  async function load() {
    setStudents(await api<Student[]>('/students'));
  }

  useEffect(() => {
    void load().catch((e) => setError(String(e)));
  }, []);

  async function onCreate(e: FormEvent) {
    e.preventDefault();
    setError('');
    try {
      const result = await api<CreateResult>('/students', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          pricingValue: Number(form.pricingValue),
        }),
      });
      setCreds(result.credentials);
      setForm(emptyForm);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Create failed');
    }
  }

  async function onDelete(id: string) {
    if (!confirm('Delete this student?')) return;
    await api(`/students/${id}`, { method: 'DELETE' });
    await load();
  }

  return (
    <div>
      <section className="hero-panel">
        <h1>Students</h1>
        <p>Create students and issue portal credentials.</p>
      </section>

      <div className="panel">
        <h2>New student</h2>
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
          {creds ? (
            <div className="success">
              Credentials: {creds.email} / {creds.temporaryPassword}
            </div>
          ) : null}
          <button type="submit">Create student</button>
        </form>
      </div>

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
                <td>{s.name}</td>
                <td>{s.cpf}</td>
                <td>
                  {s.pricingType} · {String(s.pricingValue)}
                </td>
                <td>{s.trainingLocation}</td>
                <td className="row">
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
