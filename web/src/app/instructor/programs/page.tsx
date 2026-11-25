'use client';

import { FormEvent, useEffect, useState } from 'react';
import { api } from '@/lib/api';

type Student = { id: string; name: string };
type Exercise = { id: string; name: string };
type Program = {
  id: string;
  name: string;
  durationUnit: string;
  durationValue: number;
  dueDate: string | null;
  student: { name: string };
  lists: {
    id: string;
    label: string;
    completions: unknown[];
    items: { series: number; reps: string; exercise: { name: string } }[];
  }[];
};

export default function ProgramsPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [form, setForm] = useState({
    studentId: '',
    name: 'New program',
    durationUnit: 'weeks',
    durationValue: '4',
    listLabel: 'A',
    exerciseId: '',
    series: '3',
    reps: '10-8-6',
    comment: '',
  });

  async function load() {
    const [s, e, p] = await Promise.all([
      api<Student[]>('/students'),
      api<Exercise[]>('/exercises?scope=all'),
      api<Program[]>('/programs'),
    ]);
    setStudents(s);
    setExercises(e);
    setPrograms(p);
    if (!form.studentId && s[0]) {
      setForm((f) => ({
        ...f,
        studentId: s[0].id,
        exerciseId: e[0]?.id ?? '',
      }));
    }
  }

  useEffect(() => {
    void load().catch(console.error);
  }, []);

  async function onCreate(e: FormEvent) {
    e.preventDefault();
    await api('/programs', {
      method: 'POST',
      body: JSON.stringify({
        studentId: form.studentId,
        name: form.name,
        durationUnit: form.durationUnit,
        durationValue: Number(form.durationValue),
        lists: [
          {
            label: form.listLabel,
            items: [
              {
                exerciseId: form.exerciseId,
                series: Number(form.series),
                reps: form.reps,
                comment: form.comment || undefined,
              },
            ],
          },
        ],
      }),
    });
    await load();
  }

  async function completeList(listId: string) {
    await api(`/programs/lists/${listId}/complete`, {
      method: 'POST',
      body: JSON.stringify({ note: 'Confirmed by instructor' }),
    });
    await load();
  }

  return (
    <div>
      <section className="hero-panel">
        <h1>Training programs</h1>
        <p>Multiple lists, series/reps, weeks or cycles, completion counts.</p>
      </section>

      <div className="panel">
        <h2>Create program (starter list)</h2>
        <form className="stack" onSubmit={onCreate}>
          <label>
            Student
            <select
              value={form.studentId}
              onChange={(e) =>
                setForm((f) => ({ ...f, studentId: e.target.value }))
              }
              required
            >
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Name
            <input
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              required
            />
          </label>
          <div className="row">
            <label>
              Duration unit
              <select
                value={form.durationUnit}
                onChange={(e) =>
                  setForm((f) => ({ ...f, durationUnit: e.target.value }))
                }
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
                value={form.durationValue}
                onChange={(e) =>
                  setForm((f) => ({ ...f, durationValue: e.target.value }))
                }
              />
            </label>
            <label>
              List label
              <input
                value={form.listLabel}
                onChange={(e) =>
                  setForm((f) => ({ ...f, listLabel: e.target.value }))
                }
              />
            </label>
          </div>
          <label>
            Exercise
            <select
              value={form.exerciseId}
              onChange={(e) =>
                setForm((f) => ({ ...f, exerciseId: e.target.value }))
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
                value={form.series}
                onChange={(e) =>
                  setForm((f) => ({ ...f, series: e.target.value }))
                }
              />
            </label>
            <label>
              Reps
              <input
                value={form.reps}
                onChange={(e) =>
                  setForm((f) => ({ ...f, reps: e.target.value }))
                }
              />
            </label>
          </div>
          <label>
            Comment
            <input
              value={form.comment}
              onChange={(e) =>
                setForm((f) => ({ ...f, comment: e.target.value }))
              }
            />
          </label>
          <button type="submit">Create program</button>
        </form>
      </div>

      <div className="panel">
        <h2>Programs</h2>
        {programs.map((p) => (
          <div key={p.id} className="panel" style={{ boxShadow: 'none' }}>
            <h3>
              {p.name}{' '}
              <span className="muted">
                · {p.student.name} · {p.durationValue} {p.durationUnit}
                {p.dueDate
                  ? ` · due ${new Date(p.dueDate).toLocaleDateString('pt-BR')}`
                  : ''}
              </span>
            </h3>
            {p.lists.map((list) => (
              <div key={list.id} style={{ marginTop: '0.75rem' }}>
                <div className="row">
                  <strong>List {list.label}</strong>
                  <span className="muted">
                    Completions: {list.completions.length}
                  </span>
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => void completeList(list.id)}
                  >
                    Mark complete
                  </button>
                </div>
                <ul>
                  {list.items.map((item, idx) => (
                    <li key={idx}>
                      {item.exercise.name} — {item.series}×{item.reps}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
