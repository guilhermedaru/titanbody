'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { ExerciseMedia } from '@/components/ExerciseMedia';

type Program = {
  id: string;
  name: string;
  durationUnit: string;
  durationValue: number;
  dueDate: string | null;
  lists: {
    id: string;
    label: string;
    completions: unknown[];
    items: {
      series: number;
      reps: string;
      comment: string | null;
      exercise: { id: string; name: string; description: string; gifUrl?: string | null };
    }[];
  }[];
};

export default function StudentProgramsPage() {
  const [programs, setPrograms] = useState<Program[]>([]);

  async function load() {
    setPrograms(await api<Program[]>('/programs'));
  }

  useEffect(() => {
    void load().catch(console.error);
  }, []);

  async function completeList(listId: string) {
    await api(`/programs/lists/${listId}/complete`, {
      method: 'POST',
      body: JSON.stringify({ note: 'Confirmed by student' }),
    });
    await load();
  }

  return (
    <div>
      <section className="hero-panel">
        <h1>My programs</h1>
        <p>Mark lists complete to count toward your plan.</p>
      </section>
      {programs.map((p) => (
        <div key={p.id} className="panel">
          <h2>{p.name}</h2>
          <p className="muted">
            {p.durationValue} {p.durationUnit}
            {p.dueDate
              ? ` · due ${new Date(p.dueDate).toLocaleDateString('pt-BR')}`
              : ''}
          </p>
          {p.lists.map((list) => (
            <div key={list.id} style={{ marginTop: '1rem' }}>
              <div className="row">
                <strong>List {list.label}</strong>
                <span className="muted">
                  Done {list.completions.length}×
                </span>
                <button
                  type="button"
                  className="secondary"
                  onClick={() => void completeList(list.id)}
                >
                  Mark list done
                </button>
              </div>
              <ul>
                {list.items.map((item, idx) => (
                  <li key={idx} style={{ marginBottom: '0.75rem' }}>
                    <Link href={`/student/exercises/${item.exercise.id}`}>
                      <strong>{item.exercise.name}</strong>
                    </Link>{' '}
                    — {item.series}×{item.reps}
                    {item.comment ? ` · ${item.comment}` : ''}
                    <div className="muted">{item.exercise.description}</div>
                    {item.exercise.gifUrl ? (
                      <div style={{ marginTop: '0.5rem' }}>
                        <ExerciseMedia
                          gifUrl={item.exercise.gifUrl}
                          alt={item.exercise.name}
                          compact
                        />
                      </div>
                    ) : null}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      ))}
      {!programs.length ? (
        <p className="muted">No programs assigned yet.</p>
      ) : null}
    </div>
  );
}
