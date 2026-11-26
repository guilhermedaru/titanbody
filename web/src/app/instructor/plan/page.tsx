'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

type CatalogModule = {
  key: 'basic' | 'gain_control';
  name: string;
  description: string;
};

type Entitlements = {
  modules: { basic: boolean; gain_control: boolean };
};

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

export default function InstructorPlanPage() {
  const [catalog, setCatalog] = useState<CatalogModule[]>([]);
  const [ent, setEnt] = useState<Entitlements['modules'] | null>(null);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');

  async function load() {
    const [cat, mine] = await Promise.all([
      fetch(`${API_URL}/commercial/modules`).then((r) => r.json()),
      api<Entitlements>('/entitlements/me'),
    ]);
    setCatalog(cat.modules ?? []);
    setEnt(mine.modules);
  }

  useEffect(() => {
    void load().catch((e) => setError(String(e)));
  }, []);

  async function setModule(key: string, active: boolean) {
    setError('');
    setOk('');
    try {
      await api('/entitlements/modules', {
        method: 'PATCH',
        body: JSON.stringify({ module: key, active }),
      });
      setOk(`${key} ${active ? 'enabled' : 'disabled'}.`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed');
    }
  }

  return (
    <div>
      <section className="hero-panel">
        <h1>Plan & modules</h1>
        <p>Upgrade or adjust modules for your studio anytime.</p>
      </section>

      {error ? <div className="error panel">{error}</div> : null}
      {ok ? <div className="success panel">{ok}</div> : null}

      <div className="panel stack">
        {catalog.map((m) => {
          const active = ent ? !!ent[m.key] : false;
          return (
            <div key={m.key} className="row" style={{ justifyContent: 'space-between' }}>
              <div>
                <strong>{m.name}</strong>
                <p className="muted" style={{ margin: 0 }}>
                  {m.description}
                </p>
                <span className="muted">
                  Status: {active ? 'active' : 'inactive'}
                </span>
              </div>
              {m.key === 'basic' ? (
                <button type="button" className="ghost" disabled>
                  Required
                </button>
              ) : (
                <button
                  type="button"
                  className={active ? 'ghost' : 'secondary'}
                  onClick={() => void setModule(m.key, !active)}
                >
                  {active ? 'Disable' : 'Upgrade / enable'}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
