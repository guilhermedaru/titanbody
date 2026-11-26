'use client';

import { FormEvent, useEffect, useState } from 'react';
import { api } from '@/lib/api';

type Student = {
  id: string;
  name: string;
  pricingType: string;
};

type CheckIn = {
  id: string;
  checkedInAt: string;
  latitude: number | null;
  longitude: number | null;
  isReposition: boolean;
  student: { id: string; name: string };
  missedClass: { id: string; missedAt: string } | null;
};

type Missed = {
  id: string;
  missedAt: string;
  repositionAt: string | null;
  repositioned: boolean;
  student: { id: string; name: string; pricingType: string };
};

type Pending = {
  allowsReposition: boolean;
  pending: { id: string; missedAt: string; repositionAt: string | null }[];
};

function allowsReposition(pricingType: string) {
  return pricingType === 'hourly_with_reposition';
}

export default function InstructorAttendancePage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [studentId, setStudentId] = useState('');
  const [checkIns, setCheckIns] = useState<CheckIn[]>([]);
  const [missed, setMissed] = useState<Missed[]>([]);
  const [pending, setPending] = useState<Pending | null>(null);
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const [geoStatus, setGeoStatus] = useState('Not captured');
  const [asReposition, setAsReposition] = useState(false);
  const [missedClassId, setMissedClassId] = useState('');
  const [missDate, setMissDate] = useState(
    new Date().toISOString().slice(0, 16),
  );
  const [repositionAt, setRepositionAt] = useState('');
  const [scheduleId, setScheduleId] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const selected = students.find((s) => s.id === studentId);

  async function load(forStudent = studentId) {
    const [s, cis, misses] = await Promise.all([
      api<Student[]>('/students'),
      api<CheckIn[]>(
        forStudent
          ? `/attendance/check-ins?studentId=${forStudent}`
          : '/attendance/check-ins',
      ),
      api<Missed[]>(
        forStudent
          ? `/attendance/missed?studentId=${forStudent}`
          : '/attendance/missed',
      ),
    ]);
    setStudents(s);
    setCheckIns(cis);
    setMissed(misses);
    if (!forStudent && s[0]) {
      setStudentId(s[0].id);
      forStudent = s[0].id;
    }
    if (forStudent) {
      const p = await api<Pending>(
        `/attendance/pending-repositions?studentId=${forStudent}`,
      );
      setPending(p);
      if (p.pending[0] && !missedClassId) {
        setMissedClassId(p.pending[0].id);
      }
    }
  }

  useEffect(() => {
    void load().catch((e) => setError(String(e)));
  }, []);

  useEffect(() => {
    if (!studentId) return;
    void load(studentId).catch((e) => setError(String(e)));
  }, [studentId]);

  function captureGeo() {
    if (!navigator.geolocation) {
      setGeoStatus('Geolocation not available — use manual lat/lng');
      return;
    }
    setGeoStatus('Requesting…');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(String(pos.coords.latitude));
        setLng(String(pos.coords.longitude));
        setGeoStatus('Captured from browser');
      },
      (err) => {
        setGeoStatus(`Geo failed: ${err.message} — enter manually`);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  async function onCheckIn(e: FormEvent) {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      await api('/attendance/check-ins', {
        method: 'POST',
        body: JSON.stringify({
          studentId,
          latitude: lat ? Number(lat) : undefined,
          longitude: lng ? Number(lng) : undefined,
          isReposition: asReposition || undefined,
          missedClassId: asReposition ? missedClassId : undefined,
        }),
      });
      setMessage(
        asReposition ? 'Reposition check-in recorded.' : 'Check-in recorded.',
      );
      setAsReposition(false);
      await load(studentId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Check-in failed');
    }
  }

  async function onMiss(e: FormEvent) {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      await api('/attendance/missed', {
        method: 'POST',
        body: JSON.stringify({
          studentId,
          missedAt: new Date(missDate).toISOString(),
          repositionAt: repositionAt
            ? new Date(repositionAt).toISOString()
            : undefined,
        }),
      });
      setMessage('Missed class flagged.');
      await load(studentId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Flag miss failed');
    }
  }

  async function onSchedule(e: FormEvent) {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      await api(`/attendance/missed/${scheduleId}/schedule-reposition`, {
        method: 'PATCH',
        body: JSON.stringify({
          repositionAt: new Date(repositionAt).toISOString(),
        }),
      });
      setMessage('Reposition scheduled.');
      await load(studentId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Schedule failed');
    }
  }

  return (
    <div>
      <section className="hero-panel">
        <h1>Attendance</h1>
        <p>Check-in with geolocation, flag misses, and manage repositions.</p>
      </section>

      <div className="panel row">
        <label>
          Student
          <select
            value={studentId}
            onChange={(e) => setStudentId(e.target.value)}
          >
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.pricingType})
              </option>
            ))}
          </select>
        </label>
        {selected ? (
          <p className="muted">
            Reposition allowed:{' '}
            {allowsReposition(selected.pricingType) ? 'yes' : 'no'}
          </p>
        ) : null}
      </div>

      {error ? <div className="error panel">{error}</div> : null}
      {message ? <div className="success panel">{message}</div> : null}

      <div className="panel">
        <h2>Check in</h2>
        <form className="stack" onSubmit={onCheckIn}>
          <div className="row">
            <button type="button" className="secondary" onClick={captureGeo}>
              Capture geolocation
            </button>
            <span className="muted">{geoStatus}</span>
          </div>
          <div className="row">
            <label>
              Latitude
              <input
                value={lat}
                onChange={(e) => setLat(e.target.value)}
                placeholder="-23.5505"
              />
            </label>
            <label>
              Longitude
              <input
                value={lng}
                onChange={(e) => setLng(e.target.value)}
                placeholder="-46.6333"
              />
            </label>
          </div>
          {pending?.allowsReposition && pending.pending.length > 0 ? (
            <>
              <label className="row">
                <input
                  type="checkbox"
                  checked={asReposition}
                  onChange={(e) => setAsReposition(e.target.checked)}
                />
                This check-in is a reposition for a missed class
              </label>
              {asReposition ? (
                <label>
                  Missed class
                  <select
                    value={missedClassId}
                    onChange={(e) => setMissedClassId(e.target.value)}
                  >
                    {pending.pending.map((m) => (
                      <option key={m.id} value={m.id}>
                        Missed{' '}
                        {new Date(m.missedAt).toLocaleString('pt-BR')}
                      </option>
                    ))}
                  </select>
                </label>
              ) : null}
            </>
          ) : null}
          <button type="submit">Check in student</button>
        </form>
      </div>

      {selected && allowsReposition(selected.pricingType) ? (
        <>
          <div className="panel">
            <h2>Flag missed class</h2>
            <form className="stack" onSubmit={onMiss}>
              <label>
                Missed at
                <input
                  type="datetime-local"
                  value={missDate}
                  onChange={(e) => setMissDate(e.target.value)}
                  required
                />
              </label>
              <label>
                Optional planned reposition
                <input
                  type="datetime-local"
                  value={repositionAt}
                  onChange={(e) => setRepositionAt(e.target.value)}
                />
              </label>
              <button type="submit">Flag as missed</button>
            </form>
          </div>

          <div className="panel">
            <h2>Schedule reposition</h2>
            <form className="stack" onSubmit={onSchedule}>
              <label>
                Open missed class
                <select
                  value={scheduleId}
                  onChange={(e) => setScheduleId(e.target.value)}
                  required
                >
                  <option value="">Select…</option>
                  {missed
                    .filter((m) => !m.repositioned)
                    .map((m) => (
                      <option key={m.id} value={m.id}>
                        {new Date(m.missedAt).toLocaleString('pt-BR')}
                      </option>
                    ))}
                </select>
              </label>
              <label>
                Reposition date
                <input
                  type="datetime-local"
                  value={repositionAt}
                  onChange={(e) => setRepositionAt(e.target.value)}
                  required
                />
              </label>
              <button type="submit">Schedule</button>
            </form>
          </div>
        </>
      ) : (
        <div className="panel">
          <p className="muted">
            Miss/reposition controls appear when the student uses pricing type
            <code> hourly_with_reposition</code>.
          </p>
        </div>
      )}

      <div className="panel">
        <h2>Check-ins</h2>
        <table className="table">
          <thead>
            <tr>
              <th>When</th>
              <th>Student</th>
              <th>Geo</th>
              <th>Type</th>
            </tr>
          </thead>
          <tbody>
            {checkIns.map((c) => (
              <tr key={c.id}>
                <td>{new Date(c.checkedInAt).toLocaleString('pt-BR')}</td>
                <td>{c.student.name}</td>
                <td>
                  {c.latitude != null
                    ? `${c.latitude.toFixed(4)}, ${c.longitude?.toFixed(4)}`
                    : '—'}
                </td>
                <td>
                  {c.isReposition
                    ? `Reposition${c.missedClass ? ` (missed ${new Date(c.missedClass.missedAt).toLocaleDateString('pt-BR')})` : ''}`
                    : 'Regular'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="panel">
        <h2>Missed classes</h2>
        <table className="table">
          <thead>
            <tr>
              <th>Missed</th>
              <th>Student</th>
              <th>Planned reposition</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {missed.map((m) => (
              <tr key={m.id}>
                <td>{new Date(m.missedAt).toLocaleString('pt-BR')}</td>
                <td>{m.student.name}</td>
                <td>
                  {m.repositionAt
                    ? new Date(m.repositionAt).toLocaleString('pt-BR')
                    : '—'}
                </td>
                <td>{m.repositioned ? 'Repositioned' : 'Open'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
