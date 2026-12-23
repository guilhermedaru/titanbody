'use client';

import { FormEvent, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { api } from '@/lib/api';

type Student = {
  id: string;
  name: string;
  email?: string;
  cpf: string;
  phone: string;
  whatsapp: string;
  address: string;
  birthday: string;
  trainingLocation: string;
  pricingType: string;
  pricingValue: string | number;
  user?: { email: string };
};

type Exercise = { id: string; name: string };
type Program = {
  id: string;
  name: string;
  active: boolean;
  durationUnit: string;
  durationValue: number;
  dueDate: string | null;
  createdAt: string;
  lists: {
    id: string;
    label: string;
    completions: unknown[];
    items: {
      series: number;
      reps: string;
      comment?: string | null;
      exercise: { id: string; name: string };
    }[];
  }[];
};

type Template = {
  id: string;
  name: string;
  schemaJson: { items?: string[] };
};
type MedicalRecord = {
  id: string;
  recordedAt: string;
  answersJson: Record<string, string>;
  template: { id: string; name: string };
};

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
type CompareResult = {
  entitled: boolean;
  comparison: {
    from: { id: string; recordedAt: string };
    to: { id: string; recordedAt: string };
    rows: CompareRow[];
  } | null;
  message?: string;
};

type ListDraft = {
  label: string;
  items: { exerciseId: string; series: string; reps: string; comment: string }[];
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

function emptyList(exercises: Exercise[]): ListDraft {
  return {
    label: 'A',
    items: [
      {
        exerciseId: exercises[0]?.id ?? '',
        series: '3',
        reps: '10-8-6',
        comment: '',
      },
    ],
  };
}

export default function StudentProfilePage() {
  const params = useParams<{ id: string }>();
  const id = params.id;

  const [student, setStudent] = useState<Student | null>(null);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [records, setRecords] = useState<MedicalRecord[]>([]);
  const [entitled, setEntitled] = useState(false);
  const [measurements, setMeasurements] = useState<Measurement[]>([]);
  const [compare, setCompare] = useState<CompareResult['comparison']>(null);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [showProgramForm, setShowProgramForm] = useState(false);

  const [progName, setProgName] = useState('Program');
  const [durationUnit, setDurationUnit] = useState('weeks');
  const [durationValue, setDurationValue] = useState('4');
  const [lists, setLists] = useState<ListDraft[]>([]);

  const [templateId, setTemplateId] = useState('');
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [metrics, setMetrics] = useState<Record<string, string>>({
    weightKg: '',
    waistCm: '',
    leftArmCm: '',
    rightArmCm: '',
  });

  const selectedTemplate = useMemo(
    () => templates.find((t) => t.id === templateId),
    [templates, templateId],
  );
  const currentProgram = useMemo(
    () => programs.find((p) => p.active) ?? programs[0] ?? null,
    [programs],
  );

  async function load() {
    const [s, p, e, t, status] = await Promise.all([
      api<Student>(`/students/${id}`),
      api<Program[]>(`/programs?studentId=${id}`),
      api<Exercise[]>('/exercises?scope=all'),
      api<Template[]>('/medical/templates'),
      api<{ entitled: boolean }>('/gain-control/status'),
    ]);
    setStudent(s);
    setPrograms(p);
    setExercises(e);
    setTemplates(t);
    setEntitled(status.entitled);
    if (!templateId && t[0]) setTemplateId(t[0].id);
    if (!lists.length) setLists([emptyList(e)]);

    const med = await api<MedicalRecord[]>(
      `/medical/records?studentId=${id}`,
    );
    setRecords(med);

    if (status.entitled) {
      const list = await api<{ measurements: Measurement[] }>(
        `/gain-control/measurements?studentId=${id}`,
      );
      setMeasurements(list.measurements);
      if (list.measurements.length >= 2) {
        const res = await api<CompareResult>(
          `/gain-control/compare?studentId=${id}`,
        );
        setCompare(res.comparison);
      } else {
        setCompare(null);
      }
    } else {
      setMeasurements([]);
      setCompare(null);
    }
  }

  useEffect(() => {
    void load().catch((e) => setError(String(e)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    const items = selectedTemplate?.schemaJson?.items ?? [];
    const next: Record<string, string> = {};
    for (const item of items) next[item] = answers[item] ?? '';
    setAnswers(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [templateId, selectedTemplate?.id]);

  function updateList(idx: number, patch: Partial<ListDraft>) {
    setLists((prev) => prev.map((l, i) => (i === idx ? { ...l, ...patch } : l)));
  }

  function updateItem(
    listIdx: number,
    itemIdx: number,
    patch: Partial<ListDraft['items'][0]>,
  ) {
    setLists((prev) =>
      prev.map((l, i) =>
        i !== listIdx
          ? l
          : {
              ...l,
              items: l.items.map((it, j) =>
                j === itemIdx ? { ...it, ...patch } : it,
              ),
            },
      ),
    );
  }

  async function onCreateProgram(e: FormEvent) {
    e.preventDefault();
    setError('');
    setOk('');
    try {
      await api('/programs', {
        method: 'POST',
        body: JSON.stringify({
          studentId: id,
          name: progName,
          durationUnit,
          durationValue: Number(durationValue),
          lists: lists.map((l) => ({
            label: l.label,
            items: l.items.map((it) => ({
              exerciseId: it.exerciseId,
              series: Number(it.series),
              reps: it.reps,
              comment: it.comment || undefined,
            })),
          })),
        }),
      });
      setOk('Program created.');
      setShowProgramForm(false);
      setProgName('Program');
      setLists([emptyList(exercises)]);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Program create failed');
    }
  }

  async function completeList(listId: string) {
    await api(`/programs/lists/${listId}/complete`, {
      method: 'POST',
      body: JSON.stringify({ note: 'Confirmed by instructor' }),
    });
    await load();
  }

  async function onSaveMedical(e: FormEvent) {
    e.preventDefault();
    setError('');
    setOk('');
    try {
      await api('/medical/records', {
        method: 'POST',
        body: JSON.stringify({
          studentId: id,
          templateId,
          answersJson: answers,
        }),
      });
      setOk('Medical record saved.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Medical save failed');
    }
  }

  async function onSaveMeasurement(e: FormEvent) {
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
        body: JSON.stringify({ studentId: id, metrics: payload }),
      });
      setOk('Measurement saved.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Measurement save failed');
    }
  }

  if (!student) {
    return (
      <div className="main">
        <p className="muted">{error || 'Loading profile…'}</p>
      </div>
    );
  }

  return (
    <div>
      <section className="hero-panel">
        <p className="muted">
          <Link href="/instructor/students">← Students</Link>
        </p>
        <h1>{student.name}</h1>
        <p>
          {student.user?.email ?? student.email ?? '—'} · CPF {student.cpf} ·{' '}
          {student.pricingType} {String(student.pricingValue)}
        </p>
        <div className="row">
          <Link
            className="btn ghost"
            href={`/instructor/students/${id}/pricing`}
          >
            Pricing history
          </Link>
        </div>
      </section>

      {error ? <div className="error panel">{error}</div> : null}
      {ok ? <div className="success panel">{ok}</div> : null}

      <div className="panel">
        <h2>Profile</h2>
        <p className="muted" style={{ margin: 0 }}>
          Phone {student.phone} · WhatsApp {student.whatsapp}
          <br />
          {student.address}
          <br />
          Training: {student.trainingLocation}
          <br />
          Birthday:{' '}
          {new Date(student.birthday).toLocaleDateString('pt-BR')}
        </p>
      </div>

      {/* Programs */}
      <div className="panel stack">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <h2 style={{ margin: 0 }}>Current program</h2>
          <button
            type="button"
            className="secondary"
            onClick={() => setShowProgramForm((v) => !v)}
          >
            {showProgramForm ? 'Cancel' : 'Create new program'}
          </button>
        </div>

        {currentProgram ? (
          <div>
            <h3>
              {currentProgram.name}{' '}
              <span className="muted">
                · {currentProgram.durationValue} {currentProgram.durationUnit}
                {currentProgram.dueDate
                  ? ` · due ${new Date(currentProgram.dueDate).toLocaleDateString('pt-BR')}`
                  : ''}
              </span>
            </h3>
            {currentProgram.lists.map((list) => (
              <div key={list.id} style={{ marginTop: '0.75rem' }}>
                <div className="row">
                  <strong>List {list.label}</strong>
                  <span className="muted">
                    {list.items.length} exercises · completions{' '}
                    {list.completions.length}
                  </span>
                  <button
                    type="button"
                    className="ghost"
                    onClick={() => void completeList(list.id)}
                  >
                    Mark complete
                  </button>
                </div>
                <ul>
                  {list.items.map((item, idx) => (
                    <li key={idx}>
                      <Link href={`/instructor/exercises/${item.exercise.id}`}>
                        {item.exercise.name}
                      </Link>{' '}
                      — {item.series}×{item.reps}
                      {item.comment ? ` (${item.comment})` : ''}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        ) : (
          <p className="muted">No program associated yet.</p>
        )}

        {programs.length > 1 ? (
          <details>
            <summary className="muted">
              All programs ({programs.length})
            </summary>
            <ul>
              {programs.map((p) => (
                <li key={p.id}>
                  {p.name} · {p.lists.length} lists ·{' '}
                  {new Date(p.createdAt).toLocaleDateString('pt-BR')}
                  {p.active ? '' : ' (inactive)'}
                </li>
              ))}
            </ul>
          </details>
        ) : null}

        {showProgramForm ? (
          <form className="stack" onSubmit={onCreateProgram}>
            <h3>New program for {student.name}</h3>
            <label>
              Name
              <input
                value={progName}
                onChange={(e) => setProgName(e.target.value)}
                required
              />
            </label>
            <div className="row">
              <label>
                Duration unit
                <select
                  value={durationUnit}
                  onChange={(e) => setDurationUnit(e.target.value)}
                >
                  <option value="weeks">Weeks</option>
                  <option value="cycles">Cycles</option>
                </select>
              </label>
              <label>
                Duration value
                <input
                  type="number"
                  min={1}
                  value={durationValue}
                  onChange={(e) => setDurationValue(e.target.value)}
                />
              </label>
            </div>

            {lists.map((list, listIdx) => (
              <div
                key={listIdx}
                className="panel"
                style={{ boxShadow: 'none', margin: 0 }}
              >
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <label style={{ flex: 1 }}>
                    List label
                    <input
                      value={list.label}
                      onChange={(e) =>
                        updateList(listIdx, { label: e.target.value })
                      }
                      required
                    />
                  </label>
                  {lists.length > 1 ? (
                    <button
                      type="button"
                      className="ghost"
                      onClick={() =>
                        setLists((prev) => prev.filter((_, i) => i !== listIdx))
                      }
                    >
                      Remove list
                    </button>
                  ) : null}
                </div>
                {list.items.map((item, itemIdx) => (
                  <div key={itemIdx} className="stack" style={{ marginTop: '0.75rem' }}>
                    <label>
                      Exercise
                      <select
                        value={item.exerciseId}
                        onChange={(e) =>
                          updateItem(listIdx, itemIdx, {
                            exerciseId: e.target.value,
                          })
                        }
                        required
                      >
                        {exercises.map((ex) => (
                          <option key={ex.id} value={ex.id}>
                            {ex.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <div className="row">
                      <label>
                        Series
                        <input
                          type="number"
                          min={1}
                          value={item.series}
                          onChange={(e) =>
                            updateItem(listIdx, itemIdx, {
                              series: e.target.value,
                            })
                          }
                        />
                      </label>
                      <label>
                        Reps
                        <input
                          value={item.reps}
                          onChange={(e) =>
                            updateItem(listIdx, itemIdx, {
                              reps: e.target.value,
                            })
                          }
                        />
                      </label>
                      <label>
                        Comment
                        <input
                          value={item.comment}
                          onChange={(e) =>
                            updateItem(listIdx, itemIdx, {
                              comment: e.target.value,
                            })
                          }
                        />
                      </label>
                      {list.items.length > 1 ? (
                        <button
                          type="button"
                          className="ghost"
                          onClick={() =>
                            updateList(listIdx, {
                              items: list.items.filter((_, i) => i !== itemIdx),
                            })
                          }
                        >
                          Remove
                        </button>
                      ) : null}
                    </div>
                  </div>
                ))}
                <button
                  type="button"
                  className="ghost"
                  onClick={() =>
                    updateList(listIdx, {
                      items: [
                        ...list.items,
                        {
                          exerciseId: exercises[0]?.id ?? '',
                          series: '3',
                          reps: '10',
                          comment: '',
                        },
                      ],
                    })
                  }
                >
                  + Exercise on this list
                </button>
              </div>
            ))}

            <div className="row">
              <button
                type="button"
                className="ghost"
                onClick={() =>
                  setLists((prev) => [
                    ...prev,
                    {
                      ...emptyList(exercises),
                      label: String.fromCharCode(65 + prev.length),
                    },
                  ])
                }
              >
                + Another list
              </button>
              <button type="submit">Save program</button>
            </div>
          </form>
        ) : null}
      </div>

      {/* Medical */}
      <div className="panel stack">
        <h2>Medical history</h2>
        <p className="muted">Records for this student only.</p>
        <form className="stack" onSubmit={onSaveMedical}>
          <label>
            Template
            <select
              value={templateId}
              onChange={(e) => setTemplateId(e.target.value)}
              required
            >
              {templates.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>
          {(selectedTemplate?.schemaJson?.items ?? []).map((item) => (
            <label key={item}>
              {item}
              <input
                value={answers[item] ?? ''}
                onChange={(e) =>
                  setAnswers((a) => ({ ...a, [item]: e.target.value }))
                }
              />
            </label>
          ))}
          <button type="submit">Add medical record</button>
        </form>
        <table className="table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Template</th>
              <th>Answers</th>
            </tr>
          </thead>
          <tbody>
            {records.map((r) => (
              <tr key={r.id}>
                <td>{new Date(r.recordedAt).toLocaleDateString('pt-BR')}</td>
                <td>{r.template.name}</td>
                <td>
                  {Object.entries(r.answersJson)
                    .map(([k, v]) => `${k}: ${v}`)
                    .join(' · ') || '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="muted">
          Manage templates on{' '}
          <Link href="/instructor/medical">Medical templates</Link>.
        </p>
      </div>

      {/* Gain Control */}
      <div className="panel stack">
        <h2>Gain Control</h2>
        {!entitled ? (
          <p className="muted">
            Module inactive for this studio.{' '}
            <Link href="/instructor/plan">Enable on Plan</Link> or{' '}
            <Link href="/instructor/gain-control">Gain Control</Link>.
          </p>
        ) : (
          <>
            <p className="muted">
              Default comparison: first recorded → latest (delta).
            </p>
            {compare ? (
              <table className="table">
                <thead>
                  <tr>
                    <th>Metric</th>
                    <th>
                      Initial (
                      {new Date(compare.from.recordedAt).toLocaleDateString(
                        'pt-BR',
                      )}
                      )
                    </th>
                    <th>
                      Latest (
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
                            ? `+${r.delta}`
                            : String(r.delta)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="muted">
                {measurements.length < 2
                  ? 'Need at least two measurements for the initial→latest delta.'
                  : 'No comparison yet.'}
              </p>
            )}

            <h3>History</h3>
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
                    <td>
                      {new Date(m.recordedAt).toLocaleDateString('pt-BR')}
                    </td>
                    <td>
                      {Object.entries(m.metricsJson)
                        .map(([k, v]) => `${k}: ${v}`)
                        .join(' · ')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <form className="stack" onSubmit={onSaveMeasurement}>
              <h3>New measurement</h3>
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
          </>
        )}
      </div>
    </div>
  );
}
