import { useEffect, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { BellRing, CheckCheck, Siren, Sparkles } from 'lucide-react';
import { api } from '@/lib/api';
import type { AlertConfiguration, AlertHistoryRecord } from '@/lib/types';

const emptyForm = {
  name: '',
  description: '',
  condition: 'failurePercentage > 5',
};

export default function Alerts() {
  const [configs, setConfigs] = useState<AlertConfiguration[]>([]);
  const [history, setHistory] = useState<AlertHistoryRecord[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [acknowledgingId, setAcknowledgingId] = useState<string | null>(null);

  useEffect(() => {
    void load();
  }, []);

  async function load() {
    setLoading(true);
    try {
      const [configRecords, historyRecords] = await Promise.all([
        api.listAlertConfigs(),
        api.listAlertHistory(),
      ]);
      setConfigs(configRecords);
      setHistory(historyRecords);
    } finally {
      setLoading(false);
    }
  }

  async function createAlert(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      await api.createAlertConfig({
        name: form.name,
        description: form.description,
        condition: form.condition,
        enabled: true,
        notificationChannels: ['email'],
        targets: { emails: ['ops@example.com'] },
      });
      setForm(emptyForm);
      await load();
    } finally {
      setSaving(false);
    }
  }

  async function acknowledge(id: string) {
    setAcknowledgingId(id);
    try {
      await api.acknowledgeAlert(id);
      await load();
    } finally {
      setAcknowledgingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <section className="grid gap-6 xl:grid-cols-[1fr_1.4fr]">
        <form onSubmit={createAlert} className="rounded-[32px] border border-slate-200 bg-white/85 p-6 shadow-[0_30px_70px_rgba(15,23,42,0.10)]">
          <p className="text-xs uppercase tracking-[0.28em] text-slate-500">Create alert</p>
          <h2 className="mt-2 font-display text-3xl text-slate-950">Automate escalation</h2>

          <div className="mt-6 space-y-4">
            <Field label="Alert name">
              <input
                value={form.name}
                onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                className="input-shell"
                placeholder="Quality score dip"
                required
              />
            </Field>
            <Field label="Description">
              <textarea
                value={form.description}
                onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
                className="input-shell min-h-24 resize-none"
                placeholder="Explain what the responders should know."
              />
            </Field>
            <Field label="Condition">
              <input
                value={form.condition}
                onChange={(event) => setForm((current) => ({ ...current, condition: event.target.value }))}
                className="input-shell"
                placeholder="failurePercentage > 5"
                required
              />
            </Field>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="mt-6 rounded-full bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
          >
            {saving ? 'Creating...' : 'Create alert'}
          </button>
        </form>

        <section className="rounded-[32px] border border-slate-200 bg-white/85 p-6 shadow-[0_30px_70px_rgba(15,23,42,0.10)]">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.28em] text-slate-500">Alert configs</p>
              <h3 className="mt-2 font-display text-3xl text-slate-950">Active response patterns</h3>
            </div>
            <button
              onClick={() => void load()}
              className="rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-950 hover:text-slate-950"
            >
              Reload
            </button>
          </div>

          <div className="mt-6 grid gap-4">
            {loading ? (
              <div className="rounded-[28px] border border-dashed border-slate-300 p-8 text-center text-slate-500">Loading alerts...</div>
            ) : (
              configs.map((alert) => (
                <article key={alert.id} className="rounded-[28px] border border-slate-200 bg-slate-50/80 p-5">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div>
                      <div className="flex items-center gap-3">
                        <BellRing size={18} className="text-orange-600" />
                        <h4 className="font-semibold text-slate-950">{alert.name}</h4>
                        <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-emerald-800">
                          {alert.enabled ? 'enabled' : 'disabled'}
                        </span>
                      </div>
                      <p className="mt-2 text-sm leading-6 text-slate-600">
                        {alert.description || 'No description provided yet.'}
                      </p>
                      <p className="mt-2 font-mono text-xs text-slate-500">{alert.condition}</p>
                    </div>

                    <button
                      onClick={() => void acknowledge(alert.id)}
                      disabled={acknowledgingId === alert.id}
                      className="inline-flex items-center gap-2 rounded-full bg-slate-950 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
                    >
                      <CheckCheck size={16} />
                      {acknowledgingId === alert.id ? 'Acknowledging...' : 'Trigger acknowledge'}
                    </button>
                  </div>
                </article>
              ))
            )}
          </div>
        </section>
      </section>

      <section className="rounded-[32px] border border-slate-200 bg-white/85 p-6 shadow-[0_30px_70px_rgba(15,23,42,0.10)]">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.28em] text-slate-500">History</p>
            <h3 className="mt-2 font-display text-3xl text-slate-950">Recent alert activity</h3>
          </div>
          <div className="rounded-full bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700">
            {history.length} events
          </div>
        </div>

        <div className="mt-6 grid gap-4">
          {history.length > 0 ? (
            history.map((item) => (
              <article key={item.id} className="rounded-[28px] border border-slate-200 bg-slate-50/80 p-5">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                  <div>
                    <div className="flex items-center gap-3">
                      <Siren size={18} className="text-rose-600" />
                      <h4 className="font-semibold text-slate-950">{item.alertName}</h4>
                      <SeverityPill value={item.severity} />
                    </div>
                    <p className="mt-2 text-sm leading-6 text-slate-600">{item.message}</p>
                  </div>
                  <div className="rounded-2xl bg-white px-4 py-3 text-sm text-slate-600 shadow-sm">
                    <p className="font-semibold text-slate-950">{item.status.status}</p>
                    <p className="mt-1">{formatTime(item.triggeredAt)}</p>
                  </div>
                </div>
              </article>
            ))
          ) : (
            <div className="rounded-[28px] border border-dashed border-emerald-200 bg-emerald-50 p-8 text-center text-emerald-800">
              <Sparkles className="mx-auto mb-3" size={24} />
              No alert events yet. Use “Trigger acknowledge” above to create a live entry.
            </div>
          )}
        </div>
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

function SeverityPill({ value }: { value: string }) {
  const color =
    value === 'critical'
      ? 'bg-rose-100 text-rose-800'
      : value === 'error'
        ? 'bg-orange-100 text-orange-800'
        : 'bg-cyan-100 text-cyan-800';
  return <span className={`rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] ${color}`}>{value}</span>;
}

function formatTime(value: string) {
  return new Date(value).toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}
