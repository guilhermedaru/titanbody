'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';

type Student = { id: string; name: string };
type Exercise = { id: string; name: string };
type Program = {
  id: string;
  name: string;
  durationUnit: string;
  durationValue: number;
  dueDate: string | null;
  student: { id: string; name: string };
  lists: {
    id: string;
    label: string;
    completions: unknown[];
    items: {
      series: number;
      reps: string;
      exercise: { id: string; name: string };
    }[];
  }[];
};

type ListDraft = {
  label: string;
  items: { exerciseId: string; series: string; reps: string; comment: string }[];
};

function emptyList(exercises: Exercise[], label = 'A'): ListDraft {
  return {
    label,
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

export default function ProgramsPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [studentId, setStudentId] = useState('');
  const [name, setName] = useState('Program');
  const [durationUnit, setDurationUnit] = useState('weeks');
  const [durationValue, setDurationValue] = useState('4');
  const [lists, setLists] = useState<ListDraft[]>([]);
  const [error, setError] = useState('');

  async function load() {
    const [s, e, p] = await Promise.all([
      api<Student[]>('/students'),
      api<Exercise[]>('/exercises?scope=all'),
      api<Program[]>('/programs'),
    ]);
    setStudents(s);
    setExercises(e);
    setPrograms(p);
    if (!studentId && s[0]) setStudentId(s[0].id);
    if (!lists.length) setLists([emptyList(e)]);
  }

  useEffect(() => {
    void load().catch((e) => setError(String(e)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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

  async function onCreate(e: FormEvent) {
    e.preventDefault();
    setError('');
    try {
      await api('/programs', {
        method: 'POST',
        body: JSON.stringify({
          studentId,
          name,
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
      setLists([emptyList(exercises)]);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Create failed');
    }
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
        <p>
          A program can include multiple lists; each list holds multiple
          exercises. Prefer creating from the{' '}
          <Link href="/instructor/students">student profile</Link>.
        </p>
      </section>

      {error ? <div className="error panel">{error}</div> : null}

      <div className="panel">
        <h2>Create program</h2>
        <form className="stack" onSubmit={onCreate}>
          <label>
            Student
            <select
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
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
              value={name}
              onChange={(e) => setName(e.target.value)}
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
                <div
                  key={itemIdx}
                  className="stack"
                  style={{ marginTop: '0.75rem' }}
                >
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
                  emptyList(
                    exercises,
                    String.fromCharCode(65 + prev.length),
                  ),
                ])
              }
            >
              + Another list
            </button>
            <button type="submit">Create program</button>
          </div>
        </form>
      </div>

      <div className="panel">
        <h2>Programs</h2>
        {programs.map((p) => (
          <div key={p.id} className="panel" style={{ boxShadow: 'none' }}>
            <h3>
              {p.name}{' '}
              <span className="muted">
                ·{' '}
                <Link href={`/instructor/students/${p.student.id}`}>
                  {p.student.name}
                </Link>{' '}
                · {p.durationValue} {p.durationUnit}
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
                    {list.items.length} exercises · completions{' '}
                    {list.completions.length}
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
                      <Link href={`/instructor/exercises/${item.exercise.id}`}>
                        {item.exercise.name}
                      </Link>{' '}
                      — {item.series}×{item.reps}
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
