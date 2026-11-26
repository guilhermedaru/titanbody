'use client';

import { FormEvent, useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/api';

type MuscleGroup = {
  id: string;
  name: string;
  children: { id: string; name: string }[];
};

type Exercise = {
  id: string;
  name: string;
  description: string;
  tenantId: string | null;
  muscleGroup: {
    id: string;
    name: string;
    parent: { id: string; name: string } | null;
  };
};

export default function ExercisesPage() {
  const [groups, setGroups] = useState<MuscleGroup[]>([]);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [l1, setL1] = useState('');
  const [l2, setL2] = useState('');
  const [scope, setScope] = useState<'all' | 'global' | 'custom'>('all');
  const [formL1, setFormL1] = useState('');
  const [formL2, setFormL2] = useState('');
  const [form, setForm] = useState({
    name: '',
    description: '',
  });

  const l2Options = useMemo(
    () => groups.find((g) => g.id === l1)?.children ?? [],
    [groups, l1],
  );
  const formL2Options = useMemo(
    () => groups.find((g) => g.id === formL1)?.children ?? [],
    [groups, formL1],
  );

  async function load() {
    const qs = new URLSearchParams({ scope });
    if (l1) qs.set('muscleGroupL1', l1);
    if (l2) qs.set('muscleGroupL2', l2);
    const [mg, ex] = await Promise.all([
      api<MuscleGroup[]>('/muscle-groups'),
      api<Exercise[]>(`/exercises?${qs.toString()}`),
    ]);
    setGroups(mg);
    setExercises(ex);
  }

  useEffect(() => {
    void load().catch(console.error);
  }, [l1, l2, scope]);

  async function onCreate(e: FormEvent) {
    e.preventDefault();
    const muscleGroupId = formL2 || formL1;
    if (!muscleGroupId) return;
    await api('/exercises', {
      method: 'POST',
      body: JSON.stringify({
        name: form.name,
        description: form.description,
        muscleGroupId,
      }),
    });
    setForm({ name: '', description: '' });
    setFormL1('');
    setFormL2('');
    await load();
  }

  return (
    <div>
      <section className="hero-panel">
        <h1>Exercises</h1>
        <p>Global catalog plus your custom list. Narrow with L1, then L2.</p>
      </section>

      <div className="panel row">
        <label>
          Scope
          <select
            value={scope}
            onChange={(e) => setScope(e.target.value as typeof scope)}
          >
            <option value="all">All</option>
            <option value="global">Global</option>
            <option value="custom">Custom</option>
          </select>
        </label>
        <label>
          Muscle L1
          <select
            value={l1}
            onChange={(e) => {
              setL1(e.target.value);
              setL2('');
            }}
          >
            <option value="">Any</option>
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Muscle L2
          <select
            value={l2}
            onChange={(e) => setL2(e.target.value)}
            disabled={!l1}
          >
            <option value="">Any</option>
            {l2Options.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="panel">
        <h2>Add custom exercise</h2>
        <form className="stack" onSubmit={onCreate}>
          <label>
            Name
            <input
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              required
            />
          </label>
          <label>
            Description
            <textarea
              value={form.description}
              onChange={(e) =>
                setForm((f) => ({ ...f, description: e.target.value }))
              }
              required
            />
          </label>
          <div className="row">
            <label>
              Muscle L1
              <select
                value={formL1}
                onChange={(e) => {
                  setFormL1(e.target.value);
                  setFormL2('');
                }}
                required
              >
                <option value="">Select…</option>
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Muscle L2
              <select
                value={formL2}
                onChange={(e) => setFormL2(e.target.value)}
                disabled={!formL1}
                required
              >
                <option value="">Select…</option>
                {formL2Options.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <button type="submit">Create custom</button>
        </form>
      </div>

      <div className="panel">
        <h2>Catalog ({exercises.length})</h2>
        <table className="table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Muscle</th>
              <th>Scope</th>
            </tr>
          </thead>
          <tbody>
            {exercises.map((ex) => (
              <tr key={ex.id}>
                <td>
                  <strong>{ex.name}</strong>
                  <div className="muted">{ex.description}</div>
                </td>
                <td>
                  {ex.muscleGroup.parent
                    ? `${ex.muscleGroup.parent.name} → ${ex.muscleGroup.name}`
                    : ex.muscleGroup.name}
                </td>
                <td>{ex.tenantId ? 'Custom' : 'Global'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
