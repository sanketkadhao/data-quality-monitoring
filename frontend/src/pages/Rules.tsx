import { useEffect, useMemo, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { Play, ShieldCheck, TimerReset } from 'lucide-react';
import { api } from '@/lib/api';
import type { DatasetRecord, QualityRule, RuleExecutionRecord } from '@/lib/types';

const emptyForm = {
  name: '',
  type: 'completeness',
  severity: 'warning',
  datasetId: '',
};

export default function Rules() {
  const [rules, setRules] = useState<QualityRule[]>([]);
  const [datasets, setDatasets] = useState<DatasetRecord[]>([]);
  const [executions, setExecutions] = useState<Record<string, RuleExecutionRecord[]>>({});
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [runningId, setRunningId] = useState<string | null>(null);

  useEffect(() => {
    void load();
  }, []);

  const datasetMap = useMemo(
    () => Object.fromEntries(datasets.map((dataset) => [dataset.id, dataset.name])),
    [datasets],
  );

  async function load() {
    setLoading(true);
    try {
      const [ruleRecords, datasetRecords] = await Promise.all([api.listRules(), api.listDatasets()]);
      setRules(ruleRecords);
      setDatasets(datasetRecords);
      if (!form.datasetId && datasetRecords[0]?.id) {
        setForm((current) => ({ ...current, datasetId: datasetRecords[0].id }));
      }

      const executionPairs = await Promise.all(
        ruleRecords.map(async (rule) => [rule.id, await api.getRuleExecutions(rule.id)] as const),
      );
      setExecutions(Object.fromEntries(executionPairs));
    } finally {
      setLoading(false);
    }
  }

  async function createRule(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      await api.createRule({
        name: form.name,
        type: form.type,
        severity: form.severity,
        enabled: true,
        failureThreshold: 5,
        ruleConfig:
          form.type === 'range'
            ? { datasetId: form.datasetId, column: 'price', minValue: 0, maxValue: 1000000 }
            : form.type === 'uniqueness'
              ? { datasetId: form.datasetId, columns: ['id'] }
              : { datasetId: form.datasetId, columns: ['email'] },
      });
      setForm((current) => ({ ...emptyForm, datasetId: current.datasetId }));
      await load();
    } finally {
      setSaving(false);
    }
  }

  async function runRule(rule: QualityRule) {
    const datasetId = String(rule.ruleConfig.datasetId || datasets[0]?.id || '');
    setRunningId(rule.id);
    try {
      const execution = await api.executeRule(rule.id, datasetId);
      setExecutions((current) => ({
        ...current,
        [rule.id]: [execution, ...(current[rule.id] || [])],
      }));
    } finally {
      setRunningId(null);
    }
  }

  return (
    <div className="space-y-6">
      <section className="grid gap-6 xl:grid-cols-[1fr_1.45fr]">
        <form onSubmit={createRule} className="rounded-[32px] border border-slate-200 bg-white/85 p-6 shadow-[0_30px_70px_rgba(15,23,42,0.10)]">
          <p className="text-xs uppercase tracking-[0.28em] text-slate-500">Create rule</p>
          <h2 className="mt-2 font-display text-3xl text-slate-950">Add a live guardrail</h2>

          <div className="mt-6 space-y-4">
            <Field label="Rule name">
              <input
                value={form.name}
                onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                className="input-shell"
                placeholder="Email completeness"
                required
              />
            </Field>

            <Field label="Dataset">
              <select
                value={form.datasetId}
                onChange={(event) => setForm((current) => ({ ...current, datasetId: event.target.value }))}
                className="input-shell"
              >
                {datasets.map((dataset) => (
                  <option key={dataset.id} value={dataset.id}>
                    {dataset.name}
                  </option>
                ))}
              </select>
            </Field>

            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Rule type">
                <select
                  value={form.type}
                  onChange={(event) => setForm((current) => ({ ...current, type: event.target.value }))}
                  className="input-shell"
                >
                  <option value="completeness">Completeness</option>
                  <option value="uniqueness">Uniqueness</option>
                  <option value="range">Range</option>
                </select>
              </Field>

              <Field label="Severity">
                <select
                  value={form.severity}
                  onChange={(event) => setForm((current) => ({ ...current, severity: event.target.value }))}
                  className="input-shell"
                >
                  <option value="warning">Warning</option>
                  <option value="error">Error</option>
                  <option value="critical">Critical</option>
                </select>
              </Field>
            </div>
          </div>

          <button
            type="submit"
            disabled={saving || !datasets.length}
            className="mt-6 rounded-full bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
          >
            {saving ? 'Creating...' : 'Create rule'}
          </button>
        </form>

        <section className="rounded-[32px] border border-slate-200 bg-white/85 p-6 shadow-[0_30px_70px_rgba(15,23,42,0.10)]">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-[0.28em] text-slate-500">Execution grid</p>
              <h3 className="mt-2 font-display text-3xl text-slate-950">Rules that can run now</h3>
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
              <div className="rounded-[28px] border border-dashed border-slate-300 p-8 text-center text-slate-500">Loading rules...</div>
            ) : (
              rules.map((rule) => {
                const latestExecution = executions[rule.id]?.[0];
                return (
                  <article key={rule.id} className="rounded-[28px] border border-slate-200 bg-slate-50/80 p-5">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                      <div>
                        <div className="flex flex-wrap items-center gap-3">
                          <h4 className="font-semibold text-slate-950">{rule.name}</h4>
                          <StatusPill value={rule.severity} />
                          <span className="rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-white">
                            {rule.type}
                          </span>
                        </div>
                        <p className="mt-2 text-sm text-slate-500">
                          Dataset: {datasetMap[String(rule.ruleConfig.datasetId)] || 'Unassigned'}
                        </p>
                      </div>

                      <button
                        onClick={() => void runRule(rule)}
                        disabled={runningId === rule.id}
                        className="inline-flex items-center gap-2 rounded-full bg-slate-950 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
                      >
                        {runningId === rule.id ? <TimerReset size={16} className="animate-spin" /> : <Play size={16} />}
                        Run now
                      </button>
                    </div>

                    <div className="mt-5 grid gap-4 md:grid-cols-3">
                      <ExecutionMetric label="Latest status" value={latestExecution?.result.status || 'idle'} />
                      <ExecutionMetric label="Records checked" value={String(latestExecution?.result.recordsChecked || 0)} />
                      <ExecutionMetric label="Failure rate" value={`${(latestExecution?.result.failurePercentage || 0).toFixed(1)}%`} />
                    </div>
                  </article>
                );
              })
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

function StatusPill({ value }: { value: string }) {
  const color =
    value === 'critical'
      ? 'bg-rose-100 text-rose-800'
      : value === 'error'
        ? 'bg-orange-100 text-orange-800'
        : 'bg-cyan-100 text-cyan-800';
  return <span className={`rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] ${color}`}>{value}</span>;
}

function ExecutionMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-white px-4 py-3 shadow-sm">
      <p className="text-xs uppercase tracking-[0.18em] text-slate-500">{label}</p>
      <p className="mt-2 inline-flex items-center gap-2 font-semibold text-slate-950">
        <ShieldCheck size={16} className="text-emerald-600" />
        {value}
      </p>
    </div>
  );
}
