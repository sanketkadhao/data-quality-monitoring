import { useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, Database, Radar, ShieldCheck } from 'lucide-react';
import { api } from '@/lib/api';
import type { AlertConfiguration, DatasetQuality, DatasetRecord, QualityRule } from '@/lib/types';

interface DashboardState {
  datasets: DatasetRecord[];
  rules: QualityRule[];
  alerts: AlertConfiguration[];
  quality: DatasetQuality[];
}

export default function Dashboard() {
  const [state, setState] = useState<DashboardState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void loadDashboard();
  }, []);

  async function loadDashboard() {
    try {
      setLoading(true);
      const [datasets, rules, alerts] = await Promise.all([
        api.listDatasets(),
        api.listRules(),
        api.listAlertConfigs(),
      ]);

      const quality = await Promise.all(
        datasets.map(async (dataset) => {
          try {
            return await api.getDatasetQuality(dataset.id);
          } catch {
            return {
              datasetId: dataset.id,
              qualityScore: 0,
              metrics: { totalRecords: 0, columns: 0, anomalyCount: 0, nullRateAverage: 0 },
              anomalies: [],
              lastRefreshedAt: dataset.lastRefreshedAt,
            } satisfies DatasetQuality;
          }
        }),
      );

      setState({ datasets, rules, alerts, quality });
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  }

  const metrics = useMemo(() => {
    if (!state) {
      return null;
    }

    const averageQualityScore =
      state.quality.reduce((sum, item) => sum + item.qualityScore, 0) /
      Math.max(state.quality.length, 1);

    const totalAnomalies = state.quality.reduce(
      (sum, item) => sum + item.metrics.anomalyCount,
      0,
    );

    const qualityTrend = state.quality
      .map((item) => ({
        name: state.datasets.find((dataset) => dataset.id === item.datasetId)?.name || item.datasetId,
        score: Number(item.qualityScore.toFixed(1)),
      }))
      .sort((a, b) => b.score - a.score);

    const anomalySeries = state.quality.map((item) => ({
      name: state.datasets.find((dataset) => dataset.id === item.datasetId)?.name || item.datasetId,
      anomalies: item.metrics.anomalyCount,
    }));

    const highlights = state.quality
      .flatMap((item) =>
        item.anomalies.slice(0, 2).map((anomaly) => ({
          dataset:
            state.datasets.find((dataset) => dataset.id === item.datasetId)?.name || item.datasetId,
          severity: anomaly.severity,
          details: anomaly.details,
        })),
      )
      .slice(0, 5);

    return {
      averageQualityScore,
      totalAnomalies,
      qualityTrend,
      anomalySeries,
      highlights,
    };
  }, [state]);

  if (loading) {
    return <PanelState title="Loading command center" subtitle="Pulling metrics from the backend." />;
  }

  if (error || !state || !metrics) {
    return (
      <PanelState
        title="Dashboard unavailable"
        subtitle={error || 'No dashboard data was returned.'}
        actionLabel="Retry"
        onAction={() => void loadDashboard()}
      />
    );
  }

  return (
    <div className="space-y-6">
      <section className="grid gap-4 xl:grid-cols-[1.45fr_0.95fr]">
        <div className="rounded-[32px] border border-white/40 bg-[radial-gradient(circle_at_top_left,_rgba(34,211,238,0.25),_rgba(255,255,255,0.92)_42%,_rgba(255,255,255,0.88)_100%)] p-6 shadow-[0_30px_70px_rgba(15,23,42,0.14)]">
          <p className="text-xs uppercase tracking-[0.28em] text-slate-500">Realtime picture</p>
          <div className="mt-4 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h2 className="font-display text-4xl text-slate-950">
                {metrics.averageQualityScore.toFixed(1)}%
              </h2>
              <p className="mt-2 max-w-xl text-slate-600">
                Mean quality score across {state.datasets.length} datasets, updated from the live
                backend APIs.
              </p>
            </div>
            <button
              onClick={() => void loadDashboard()}
              className="rounded-full bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              Refresh snapshot
            </button>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard icon={Database} label="Datasets" value={state.datasets.length} tone="cyan" />
            <MetricCard icon={ShieldCheck} label="Rules" value={state.rules.length} tone="emerald" />
            <MetricCard icon={AlertTriangle} label="Alert configs" value={state.alerts.length} tone="orange" />
            <MetricCard icon={Radar} label="Anomalies" value={metrics.totalAnomalies} tone="rose" />
          </div>
        </div>

        <div className="rounded-[32px] border border-slate-200 bg-white/85 p-6 shadow-[0_30px_70px_rgba(15,23,42,0.10)]">
          <p className="text-xs uppercase tracking-[0.28em] text-slate-500">Signal queue</p>
          <div className="mt-5 space-y-3">
            {metrics.highlights.length > 0 ? (
              metrics.highlights.map((item, index) => (
                <div key={`${item.dataset}-${index}`} className="rounded-3xl border border-slate-200 bg-slate-50/80 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-semibold text-slate-950">{item.dataset}</p>
                    <SeverityPill severity={item.severity} />
                  </div>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{item.details}</p>
                </div>
              ))
            ) : (
              <div className="rounded-3xl border border-dashed border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-800">
                No active anomaly highlights right now. The datasets are looking healthy.
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <ChartCard title="Dataset Quality Scores" subtitle="Current quality grade by dataset">
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={metrics.qualityTrend}>
              <defs>
                <linearGradient id="qualityFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#14b8a6" stopOpacity={0.9} />
                  <stop offset="95%" stopColor="#14b8a6" stopOpacity={0.08} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" />
              <XAxis dataKey="name" stroke="#475569" />
              <YAxis stroke="#475569" domain={[0, 100]} />
              <Tooltip />
              <Area type="monotone" dataKey="score" stroke="#0f766e" fill="url(#qualityFill)" strokeWidth={3} />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Anomaly Count" subtitle="How many signals each dataset currently reports">
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={metrics.anomalySeries}>
              <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" />
              <XAxis dataKey="name" stroke="#475569" />
              <YAxis stroke="#475569" />
              <Tooltip />
              <Bar dataKey="anomalies" fill="#f97316" radius={[10, 10, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </section>

      <section className="rounded-[32px] border border-slate-200 bg-white/85 p-6 shadow-[0_30px_70px_rgba(15,23,42,0.10)]">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.28em] text-slate-500">Datasets</p>
            <h3 className="mt-1 font-display text-2xl text-slate-950">Operational inventory</h3>
          </div>
          <button
            onClick={() => void loadDashboard()}
            className="rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-950 hover:text-slate-950"
          >
            Refresh list
          </button>
        </div>

        <div className="mt-6 grid gap-4 lg:grid-cols-3">
          {state.datasets.map((dataset) => {
            const quality = state.quality.find((item) => item.datasetId === dataset.id);
            return (
              <div key={dataset.id} className="rounded-[28px] border border-slate-200 bg-slate-50/80 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-slate-950">{dataset.name}</p>
                    <p className="mt-1 text-sm text-slate-500">{dataset.description || 'No description provided'}</p>
                  </div>
                  <span className="rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-white">
                    {dataset.active ? 'Live' : 'Paused'}
                  </span>
                </div>
                <dl className="mt-5 grid grid-cols-2 gap-4 text-sm">
                  <StatItem label="Quality" value={`${quality?.qualityScore.toFixed(1) || '0.0'}%`} />
                  <StatItem label="Records" value={formatCompact(quality?.metrics.totalRecords || 0)} />
                  <StatItem label="Columns" value={String(quality?.metrics.columns || 0)} />
                  <StatItem label="Refreshed" value={formatTime(dataset.lastRefreshedAt)} />
                </dl>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function MetricCard({
  icon: Icon,
  label,
  value,
  tone,
}: {
  icon: typeof Database;
  label: string;
  value: string | number;
  tone: 'cyan' | 'emerald' | 'orange' | 'rose';
}) {
  const toneClass = {
    cyan: 'from-cyan-100 to-teal-100 text-cyan-800',
    emerald: 'from-emerald-100 to-lime-100 text-emerald-800',
    orange: 'from-orange-100 to-amber-100 text-orange-800',
    rose: 'from-rose-100 to-pink-100 text-rose-800',
  }[tone];

  return (
    <div className="rounded-[26px] border border-white/50 bg-white/80 p-4">
      <div className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${toneClass}`}>
        <Icon size={20} />
      </div>
      <p className="mt-4 text-sm uppercase tracking-[0.18em] text-slate-500">{label}</p>
      <p className="mt-2 font-display text-3xl text-slate-950">{value}</p>
    </div>
  );
}

function ChartCard({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <div className="rounded-[32px] border border-slate-200 bg-white/85 p-6 shadow-[0_30px_70px_rgba(15,23,42,0.10)]">
      <p className="text-xs uppercase tracking-[0.28em] text-slate-500">{subtitle}</p>
      <h3 className="mt-2 font-display text-2xl text-slate-950">{title}</h3>
      <div className="mt-6">{children}</div>
    </div>
  );
}

function SeverityPill({ severity }: { severity: string }) {
  const color =
    severity === 'critical'
      ? 'bg-rose-100 text-rose-800'
      : severity === 'high'
        ? 'bg-orange-100 text-orange-800'
        : severity === 'medium'
          ? 'bg-cyan-100 text-cyan-800'
          : 'bg-emerald-100 text-emerald-800';

  return <span className={`rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] ${color}`}>{severity}</span>;
}

function StatItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-[0.18em] text-slate-500">{label}</dt>
      <dd className="mt-1 font-semibold text-slate-900">{value}</dd>
    </div>
  );
}

function PanelState({
  title,
  subtitle,
  actionLabel,
  onAction,
}: {
  title: string;
  subtitle: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="rounded-[32px] border border-slate-200 bg-white/80 p-10 text-center shadow-[0_30px_70px_rgba(15,23,42,0.10)]">
      <h2 className="font-display text-3xl text-slate-950">{title}</h2>
      <p className="mx-auto mt-3 max-w-xl text-slate-600">{subtitle}</p>
      {actionLabel && onAction ? (
        <button
          onClick={onAction}
          className="mt-6 rounded-full bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
        >
          {actionLabel}
        </button>
      ) : null}
    </div>
  );
}

function formatCompact(value: number) {
  return new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(value);
}

function formatTime(value: string) {
  return new Date(value).toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}
