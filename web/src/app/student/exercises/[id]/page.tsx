'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { api } from '@/lib/api';
import { ExerciseMedia } from '@/components/ExerciseMedia';

type Exercise = {
  id: string;
  name: string;
  description: string;
  gifUrl: string | null;
  muscleGroup: {
    name: string;
    parent: { name: string } | null;
  };
};

export default function StudentExerciseDetailPage() {
  const params = useParams<{ id: string }>();
  const [exercise, setExercise] = useState<Exercise | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    void api<Exercise>(`/exercises/${params.id}`)
      .then(setExercise)
      .catch((err) =>
        setError(err instanceof Error ? err.message : 'Failed to load'),
      );
  }, [params.id]);

  return (
    <div>
      <section className="hero-panel">
        <p>
          <Link href="/student/programs">← My programs</Link>
        </p>
        <h1>{exercise?.name ?? 'Exercise'}</h1>
        {exercise ? (
          <p>
            {exercise.muscleGroup.parent
              ? `${exercise.muscleGroup.parent.name} → ${exercise.muscleGroup.name}`
              : exercise.muscleGroup.name}
          </p>
        ) : null}
      </section>
      {error ? <div className="error panel">{error}</div> : null}
      {exercise ? (
        <div className="panel">
          <h2>How to perform</h2>
          <ExerciseMedia gifUrl={exercise.gifUrl} alt={exercise.name} />
          <p style={{ marginTop: '1rem' }}>{exercise.description}</p>
        </div>
      ) : !error ? (
        <p className="muted">Loading exercise…</p>
      ) : null}
    </div>
  );
}
