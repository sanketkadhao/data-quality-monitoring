import { Outlet, Link, useLocation } from 'react-router-dom';
import {
  Activity,
  BellRing,
  Database,
  HardDrive,
  ShieldCheck,
  Sparkles,
  Workflow,
} from 'lucide-react';
import { API_BASE } from '@/lib/api';

const navigation = [
  { to: '/', label: 'Command Center', icon: Activity, accent: 'from-cyan-400 to-teal-300' },
  { to: '/datasources', label: 'Sources', icon: HardDrive, accent: 'from-orange-400 to-amber-300' },
  { to: '/datasets', label: 'Datasets', icon: Database, accent: 'from-emerald-400 to-lime-300' },
  { to: '/rules', label: 'Rules', icon: Workflow, accent: 'from-rose-400 to-fuchsia-300' },
  { to: '/alerts', label: 'Alerts', icon: BellRing, accent: 'from-red-400 to-orange-300' },
];

export default function Layout() {
  const location = useLocation();

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)]">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-20 top-0 h-72 w-72 rounded-full bg-cyan-400/20 blur-3xl" />
        <div className="absolute right-0 top-24 h-96 w-96 rounded-full bg-orange-300/20 blur-3xl" />
        <div className="absolute bottom-0 left-1/3 h-80 w-80 rounded-full bg-lime-300/20 blur-3xl" />
      </div>

      <div className="relative flex min-h-screen">
        <aside className="hidden w-80 shrink-0 border-r border-white/10 bg-slate-950/75 px-6 py-8 backdrop-blur-xl lg:block">
          <div className="rounded-[28px] border border-white/10 bg-white/5 p-6 shadow-2xl shadow-slate-950/40">
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-300 via-teal-200 to-lime-200 text-slate-950">
                <ShieldCheck size={24} />
              </div>
              <div>
                <p className="font-display text-xl tracking-wide text-white">Pulseboard</p>
                <p className="text-sm text-slate-300">Data quality cockpit</p>
              </div>
            </div>

            <div className="rounded-3xl bg-slate-900/80 p-4">
              <p className="text-xs uppercase tracking-[0.28em] text-slate-400">Live endpoint</p>
              <p className="mt-2 break-all font-mono text-sm text-cyan-200">{API_BASE}</p>
              <div className="mt-4 flex items-center gap-2 text-sm text-emerald-300">
                <Sparkles size={16} />
                <span>Frontend is connected to the running backend.</span>
              </div>
            </div>
          </div>

          <nav className="mt-8 space-y-3">
            {navigation.map(({ to, label, icon: Icon, accent }) => {
              const active =
                location.pathname === to ||
                (to !== '/' && location.pathname.startsWith(to));

              return (
                <Link
                  key={to}
                  to={to}
                  className={`group flex items-center gap-4 rounded-[24px] border px-4 py-4 transition-all ${
                    active
                      ? 'border-cyan-200/20 bg-white/10 shadow-lg shadow-cyan-950/20'
                      : 'border-white/5 bg-white/5 hover:border-white/15 hover:bg-white/8'
                  }`}
                >
                  <div
                    className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${accent} text-slate-950`}
                  >
                    <Icon size={20} />
                  </div>
                  <div>
                    <p className="font-medium text-white">{label}</p>
                    <p className="text-sm text-slate-400">
                      {active ? 'Currently selected' : 'Open panel'}
                    </p>
                  </div>
                </Link>
              );
            })}
          </nav>
        </aside>

        <div className="flex min-h-screen flex-1 flex-col">
          <header className="border-b border-slate-200/60 bg-white/70 px-5 py-4 backdrop-blur-xl sm:px-8">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="text-xs uppercase tracking-[0.28em] text-slate-500">Realtime supervision</p>
                <h1 className="mt-1 font-display text-3xl text-slate-950">Operational data quality</h1>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:flex">
                <StatusChip label="Backend" value="Online" tone="good" />
                <StatusChip label="Monitoring" value="Live" tone="info" />
                <StatusChip label="Action mode" value="Writable" tone="warm" />
              </div>
            </div>
          </header>

          <main className="flex-1 px-4 py-5 sm:px-8 sm:py-8">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}

function StatusChip({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: 'good' | 'info' | 'warm';
}) {
  const toneClass =
    tone === 'good'
      ? 'bg-emerald-100 text-emerald-800'
      : tone === 'info'
        ? 'bg-cyan-100 text-cyan-800'
        : 'bg-orange-100 text-orange-800';

  return (
    <div className="rounded-2xl border border-slate-200 bg-white/80 px-4 py-3 shadow-sm">
      <p className="text-xs uppercase tracking-[0.2em] text-slate-500">{label}</p>
      <p className={`mt-1 inline-flex rounded-full px-2.5 py-1 text-sm font-semibold ${toneClass}`}>
        {value}
      </p>
    </div>
  );
}
