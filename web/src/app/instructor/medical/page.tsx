'use client';

import { FormEvent, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';

type Student = { id: string; name: string };
type Template = {
  id: string;
  name: string;
  tenantId: string | null;
  schemaJson: { items?: string[] };
};
type RecordRow = {
  id: string;
  recordedAt: string;
  answersJson: Record<string, string>;
  template: { id: string; name: string };
  student?: { id: string; name: string };
};

function templateItems(t: Template | undefined): string[] {
  return t?.schemaJson?.items ?? [];
}

export default function InstructorMedicalPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [records, setRecords] = useState<RecordRow[]>([]);
  const [studentId, setStudentId] = useState('');
  const [templateId, setTemplateId] = useState('');
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [newName, setNewName] = useState('Custom intake');
  const [newItems, setNewItems] = useState('Joint pain\nSleep quality\nStress');
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');

  const selectedTemplate = useMemo(
    () => templates.find((t) => t.id === templateId),
    [templates, templateId],
  );

  async function load(forStudent = studentId) {
    const [s, t, r] = await Promise.all([
      api<Student[]>('/students'),
      api<Template[]>('/medical/templates'),
      api<RecordRow[]>(
        forStudent
          ? `/medical/records?studentId=${forStudent}`
          : '/medical/records',
      ),
    ]);
    setStudents(s);
    setTemplates(t);
    setRecords(r);
    if (!forStudent && s[0]) {
      setStudentId(s[0].id);
    }
    if (!templateId && t[0]) {
      setTemplateId(t[0].id);
    }
  }

  useEffect(() => {
    void load().catch((e) => setError(String(e)));
  }, []);

  useEffect(() => {
    if (!studentId) return;
    void load(studentId).catch((e) => setError(String(e)));
  }, [studentId]);

  useEffect(() => {
    const items = templateItems(selectedTemplate);
    const next: Record<string, string> = {};
    for (const item of items) next[item] = answers[item] ?? '';
    setAnswers(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [templateId, selectedTemplate?.id]);

  async function onCreateTemplate(e: FormEvent) {
    e.preventDefault();
    setError('');
    setOk('');
    const items = newItems
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    try {
      await api('/medical/templates', {
        method: 'POST',
        body: JSON.stringify({ name: newName, schemaJson: { items } }),
      });
      setOk('Custom template created.');
      await load(studentId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Create template failed');
    }
  }

  async function onFill(e: FormEvent) {
    e.preventDefault();
    setError('');
    setOk('');
    try {
      await api('/medical/records', {
        method: 'POST',
        body: JSON.stringify({
          studentId,
          templateId,
          answersJson: answers,
        }),
      });
      setOk('Medical record saved.');
      await load(studentId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save record failed');
    }
  }

  return (
    <div>
      <section className="hero-panel">
        <h1>Medical templates</h1>
        <p>
          Medical history belongs to a student. Manage templates here; fill and
          review records on each{' '}
          <Link href="/instructor/students">student profile</Link>.
        </p>
      </section>

      {error ? <div className="error panel">{error}</div> : null}
      {ok ? <div className="success panel">{ok}</div> : null}

      <div className="panel">
        <h2>Custom template</h2>
        <form className="stack" onSubmit={onCreateTemplate}>
          <label>
            Name
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              required
            />
          </label>
          <label>
            Checklist items (one per line)
            <textarea
              rows={5}
              value={newItems}
              onChange={(e) => setNewItems(e.target.value)}
              required
            />
          </label>
          <button type="submit">Save custom template</button>
        </form>
        <p className="muted" style={{ marginTop: '1rem' }}>
          Available templates:{' '}
          {templates
            .map((t) => `${t.name}${t.tenantId ? ' (custom)' : ' (default)'}`)
            .join(' · ')}
        </p>
      </div>

      <div className="panel">
        <h2>Fill student record</h2>
        <p className="muted">
          Prefer the student profile for day-to-day medical work. Student is
          required for every record.
        </p>
        <form className="stack" onSubmit={onFill}>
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
          {studentId ? (
            <p className="muted">
              <Link href={`/instructor/students/${studentId}`}>
                Open this student&apos;s profile →
              </Link>
            </p>
          ) : null}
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
                  {t.tenantId ? ' (custom)' : ' (default)'}
                </option>
              ))}
            </select>
          </label>
          {templateItems(selectedTemplate).map((item) => (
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
          <button type="submit">Save record</button>
        </form>
      </div>

      <div className="panel">
        <h2>Records</h2>
        {records.map((r) => (
          <div key={r.id} style={{ marginBottom: '1rem' }}>
            <strong>{r.template.name}</strong>{' '}
            <span className="muted">
              · {new Date(r.recordedAt).toLocaleString('pt-BR')}
              {r.student ? ` · ${r.student.name}` : ''}
            </span>
            <ul>
              {Object.entries(r.answersJson).map(([k, v]) => (
                <li key={k}>
                  <strong>{k}:</strong> {String(v)}
                </li>
              ))}
            </ul>
          </div>
        ))}
        {!records.length ? (
          <p className="muted">No records for this student yet.</p>
        ) : null}
      </div>
    </div>
  );
}
