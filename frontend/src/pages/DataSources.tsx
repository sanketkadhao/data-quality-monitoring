import { useEffect, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { HardDrive, PlugZap, RefreshCw } from 'lucide-react';
import { api } from '@/lib/api';
import type { DataSourceRecord } from '@/lib/types';

const emptyForm = {
  name: '',
  type: 'postgres',
  description: '',
};

export default function DataSources() {
  const [items, setItems] = useState<DataSourceRecord[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testingId, setTestingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    void load();
  }, []);

  async function load() {
    setLoading(true);
    try {
      setItems(await api.listDataSources());
    } finally {
      setLoading(false);
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      await api.createDataSource({
        name: form.name,
        type: form.type,
        description: form.description,
        config: {},
      });
      setForm(emptyForm);
      setFeedback('Data source created.');
      await load();
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : 'Failed to create source');
    } finally {
      setSaving(false);
    }
  }

  async function testSource(id: string) {
    setTestingId(id);
    setFeedback(null);
    try {
      const result = await api.testDataSource(id);
      setFeedback(`Connection test completed: ${result.connected ? 'connected' : 'not connected'}.`);
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : 'Connection test failed');
    } finally {
      setTestingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <section className="grid gap-6 xl:grid-cols-[1.05fr_1.35fr]">
        <form onSubmit={submit} className="rounded-[32px] border border-slate-200 bg-white/85 p-6 shadow-[0_30px_70px_rgba(15,23,42,0.10)]">
          <p className="text-xs uppercase tracking-[0.28em] text-slate-500">Create source</p>
          <h2 className="mt-2 font-display text-3xl text-slate-950">Register a connector</h2>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            Add a new source to the monitoring workspace. The backend seeds demo data, and this form now talks to the live API.
          </p>

          <div className="mt-6 space-y-4">
            <Field label="Display name">
              <input
                value={form.name}
                onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                className="input-shell"
                placeholder="Warehouse primary"
                required
              />
            </Field>

            <Field label="Source type">
              <select
                value={form.type}
                onChange={(event) => setForm((current) => ({ ...current, type: event.target.value }))}
                className="input-shell"
              >
                <option value="postgres">PostgreSQL</option>
                <option value="mongodb">MongoDB</option>
                <option value="mysql">MySQL</option>
                <option value="bigquery">BigQuery</option>
              </select>
            </Field>

            <Field label="Description">
              <textarea
                value={form.description}
                onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
                className="input-shell min-h-28 resize-none"
                placeholder="Explain what this source feeds into the monitoring stack."
              />
            </Field>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={saving}
              className="rounded-full bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Create source'}
            </button>
            <button
              type="button"
              onClick={() => void load()}
              className="rounded-full border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:border-slate-950 hover:text-slate-950"
            >
              Refresh
            </button>
          </div>

          {feedback ? <p className="mt-4 text-sm text-slate-600">{feedback}</p> : null}
        </form>

        <section className="rounded-[32px] border border-slate-200 bg-white/85 p-6 shadow-[0_30px_70px_rgba(15,23,42,0.10)]">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.28em] text-slate-500">Inventory</p>
              <h3 className="mt-2 font-display text-3xl text-slate-950">Connected systems</h3>
            </div>
            <div className="rounded-full bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700">
              {items.length} sources
            </div>
          </div>

          <div className="mt-6 grid gap-4">
            {loading ? (
              <div className="rounded-[28px] border border-dashed border-slate-300 p-8 text-center text-slate-500">Loading sources...</div>
            ) : (
              items.map((source) => (
                <article key={source.id} className="rounded-[28px] border border-slate-200 bg-slate-50/80 p-5">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div className="flex items-start gap-4">
                      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-100 to-amber-100 text-orange-700">
                        <HardDrive size={22} />
                      </div>
                      <div>
                        <h4 className="font-semibold text-slate-950">{source.name}</h4>
                        <p className="mt-1 text-sm uppercase tracking-[0.18em] text-slate-500">{source.type}</p>
                        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
                          {source.description || 'No description provided yet.'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <StateBadge state={source.status} />
                      <button
                        onClick={() => void testSource(source.id)}
                        disabled={testingId === source.id}
                        className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-950 hover:text-white disabled:opacity-60"
                      >
                        {testingId === source.id ? <RefreshCw size={16} className="animate-spin" /> : <PlugZap size={16} />}
                        Test
                      </button>
                    </div>
                  </div>
                </article>
              ))
            )}
          </div>
        </section>
      </section>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-2 block text-xs uppercase tracking-[0.2em] text-slate-500">{label}</span>
      {children}
    </label>
  );
}

function StateBadge({ state }: { state: string }) {
  const color =
    state === 'connected'
      ? 'bg-emerald-100 text-emerald-800'
      : 'bg-slate-200 text-slate-700';

  return <span className={`rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] ${color}`}>{state}</span>;
}
