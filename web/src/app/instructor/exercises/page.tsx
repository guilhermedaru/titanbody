'use client';

import { FormEvent, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { api, apiForm } from '@/lib/api';
import { ExerciseMedia } from '@/components/ExerciseMedia';

type MuscleGroup = {
  id: string;
  name: string;
  children: { id: string; name: string }[];
};

type Exercise = {
  id: string;
  name: string;
  description: string;
  gifUrl: string | null;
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
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [fileKey, setFileKey] = useState(0);
  const [error, setError] = useState('');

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
    setError('');
    const muscleGroupId = formL2 || formL1;
    if (!muscleGroupId) return;
    try {
      const created = await api<Exercise>('/exercises', {
        method: 'POST',
        body: JSON.stringify({
          name: form.name,
          description: form.description,
          muscleGroupId,
        }),
      });
      if (mediaFile) {
        const body = new FormData();
        body.append('file', mediaFile);
        await apiForm(`/exercises/${created.id}/media`, body);
      }
      setForm({ name: '', description: '' });
      setFormL1('');
      setFormL2('');
      setMediaFile(null);
      setFileKey((k) => k + 1);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create exercise');
    }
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
        {error ? <div className="error">{error}</div> : null}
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
          <label>
            Execution GIF or video
            <input
              key={fileKey}
              type="file"
              accept="image/gif,video/mp4,video/webm,.gif,.mp4,.webm"
              onChange={(e) => setMediaFile(e.target.files?.[0] ?? null)}
            />
            <span className="muted">
              GIF preferred (max 8 MB). MP4/WebM also accepted (max 20 MB).
            </span>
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
              <th>Media</th>
              <th>Name</th>
              <th>Muscle</th>
              <th>Scope</th>
            </tr>
          </thead>
          <tbody>
            {exercises.map((ex) => (
              <tr key={ex.id}>
                <td className="exercise-thumb-cell">
                  <Link href={`/instructor/exercises/${ex.id}`}>
                    <ExerciseMedia gifUrl={ex.gifUrl} alt={ex.name} compact />
                  </Link>
                </td>
                <td>
                  <Link href={`/instructor/exercises/${ex.id}`}>
                    <strong>{ex.name}</strong>
                  </Link>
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
