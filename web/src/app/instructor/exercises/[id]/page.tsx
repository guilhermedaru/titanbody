'use client';

import { FormEvent, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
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
  muscleGroupId: string;
  muscleGroup: {
    id: string;
    name: string;
    parent: { id: string; name: string } | null;
  };
};

export default function InstructorExerciseDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const [exercise, setExercise] = useState<Exercise | null>(null);
  const [groups, setGroups] = useState<MuscleGroup[]>([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [formL1, setFormL1] = useState('');
  const [formL2, setFormL2] = useState('');
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [fileKey, setFileKey] = useState(0);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const canEdit = Boolean(exercise?.tenantId);
  const formL2Options = useMemo(
    () => groups.find((g) => g.id === formL1)?.children ?? [],
    [groups, formL1],
  );

  async function load() {
    const [ex, mg] = await Promise.all([
      api<Exercise>(`/exercises/${id}`),
      api<MuscleGroup[]>('/muscle-groups'),
    ]);
    setExercise(ex);
    setGroups(mg);
    setName(ex.name);
    setDescription(ex.description);
    const parent = ex.muscleGroup.parent;
    if (parent) {
      setFormL1(parent.id);
      setFormL2(ex.muscleGroup.id);
    } else {
      setFormL1(ex.muscleGroup.id);
      setFormL2('');
    }
  }

  useEffect(() => {
    void load().catch((err) =>
      setError(err instanceof Error ? err.message : 'Failed to load'),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function onSave(e: FormEvent) {
    e.preventDefault();
    if (!canEdit) return;
    setSaving(true);
    setError('');
    try {
      const muscleGroupId = formL2 || formL1;
      await api(`/exercises/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ name, description, muscleGroupId }),
      });
      if (mediaFile) {
        const body = new FormData();
        body.append('file', mediaFile);
        await apiForm(`/exercises/${id}/media`, body);
        setMediaFile(null);
        setFileKey((k) => k + 1);
      }
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  async function onClearMedia() {
    setError('');
    try {
      await api(`/exercises/${id}/media`, { method: 'DELETE' });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not remove media');
    }
  }

  if (!exercise && !error) {
    return <p className="muted">Loading exercise…</p>;
  }

  return (
    <div>
      <section className="hero-panel">
        <p>
          <Link href="/instructor/exercises">← Exercises</Link>
        </p>
        <h1>{exercise?.name ?? 'Exercise'}</h1>
        <p>
          {exercise?.tenantId ? 'Custom exercise' : 'Global catalog'}
          {exercise?.muscleGroup
            ? ` · ${
                exercise.muscleGroup.parent
                  ? `${exercise.muscleGroup.parent.name} → ${exercise.muscleGroup.name}`
                  : exercise.muscleGroup.name
              }`
            : ''}
        </p>
      </section>

      {error ? <div className="error panel">{error}</div> : null}

      {exercise ? (
        <div className="panel">
          <h2>Execution</h2>
          <ExerciseMedia gifUrl={exercise.gifUrl} alt={exercise.name} />
          <p style={{ marginTop: '1rem' }}>{exercise.description}</p>
        </div>
      ) : null}

      {exercise && canEdit ? (
        <div className="panel">
          <h2>Edit custom exercise</h2>
          <form className="stack" onSubmit={onSave}>
            <label>
              Name
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </label>
            <label>
              Description
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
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
            <label>
              Replace execution GIF or video
              <input
                key={fileKey}
                type="file"
                accept="image/gif,video/mp4,video/webm,.gif,.mp4,.webm"
                onChange={(e) => setMediaFile(e.target.files?.[0] ?? null)}
              />
            </label>
            <div className="row">
              <button type="submit" disabled={saving}>
                {saving ? 'Saving…' : 'Save changes'}
              </button>
              {exercise.gifUrl ? (
                <button
                  type="button"
                  className="ghost"
                  onClick={() => void onClearMedia()}
                >
                  Remove media
                </button>
              ) : null}
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}
