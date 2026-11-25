'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';

type DueAlerts = {
  alertWindowDays: number;
  programs: {
    id: string;
    name: string;
    dueDate: string | null;
    studentName: string;
  }[];
};

export default function InstructorHome() {
  const [alerts, setAlerts] = useState<DueAlerts | null>(null);
  const [studentCount, setStudentCount] = useState(0);

  useEffect(() => {
    void (async () => {
      const [students, due] = await Promise.all([
        api<unknown[]>('/students'),
        api<DueAlerts>('/programs/due-alerts'),
      ]);
      setStudentCount(students.length);
      setAlerts(due);
    })().catch(console.error);
  }, []);

  return (
    <div>
      <section className="hero-panel">
        <h1>Instructor portal</h1>
        <p>Manage students, exercises, and training programs.</p>
      </section>
      <div className="panel">
        <h2>At a glance</h2>
        <p className="muted">{studentCount} students in your tenant</p>
        <div className="row">
          <Link className="btn" href="/instructor/students">
            Students
          </Link>
          <Link className="btn secondary" href="/instructor/exercises">
            Exercises
          </Link>
          <Link className="btn secondary" href="/instructor/programs">
            Programs
          </Link>
        </div>
      </div>
      <div className="panel">
        <h2>Due-date alerts</h2>
        <p className="muted">
          Programs due within {alerts?.alertWindowDays ?? 7} days
        </p>
        {alerts?.programs.length ? (
          <table className="table">
            <thead>
              <tr>
                <th>Program</th>
                <th>Student</th>
                <th>Due</th>
              </tr>
            </thead>
            <tbody>
              {alerts.programs.map((p) => (
                <tr key={p.id}>
                  <td>{p.name}</td>
                  <td>{p.studentName}</td>
                  <td>
                    {p.dueDate
                      ? new Date(p.dueDate).toLocaleDateString('pt-BR')
                      : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="muted">No programs nearing due date.</p>
        )}
      </div>
    </div>
  );
}
