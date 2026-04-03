import { useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Database,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { api } from '@/lib/api';
import type {
  DatasetEntriesResponse,
  DatasetMetrics,
  DatasetProfile,
  DatasetQuality,
  DatasetRecord,
  DatasetSchema,
} from '@/lib/types';

type TabKey = 'entries' | 'schema' | 'profile' | 'metrics' | 'quality';

export default function DatasetDetails() {
  const { id = '' } = useParams();
  const [dataset, setDataset] = useState<DatasetRecord | null>(null);
  const [quality, setQuality] = useState<DatasetQuality | null>(null);
  const [schema, setSchema] = useState<DatasetSchema | null>(null);
  const [profile, setProfile] = useState<DatasetProfile | null>(null);
  const [metrics, setMetrics] = useState<DatasetMetrics | null>(null);
  const [entries, setEntries] = useState<DatasetEntriesResponse | null>(null);
  const [tab, setTab] = useState<TabKey>('entries');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState({
    page: 1,
    pageSize: 8,
    search: '',
    sortBy: '',
    sortOrder: 'asc' as 'asc' | 'desc',
  });
  const [loading, setLoading] = useState(true);
  const [editorMode, setEditorMode] = useState<'create' | 'edit'>('create');
  const [editorRowId, setEditorRowId] = useState<string | null>(null);
  const [editorText, setEditorText] = useState('{\n  \n}');
  const [editorMessage, setEditorMessage] = useState<string | null>(null);
  const [savingEntry, setSavingEntry] = useState(false);

  useEffect(() => {
    void loadDetails();
  }, [id]);

  useEffect(() => {
    if (!id) {
      return;
    }
    void loadEntries();
  }, [id, query.page, query.pageSize, query.search, query.sortBy, query.sortOrder]);

  async function loadDetails() {
    if (!id) {
      return;
    }
    setLoading(true);
    try {
      const [datasetRecord, qualityRecord, schemaRecord, profileRecord, metricsRecord] =
        await Promise.all([
          api.getDataset(id),
          api.getDatasetQuality(id),
          api.getDatasetSchema(id),
          api.getDatasetProfile(id),
          api.getDatasetMetrics(id),
        ]);
      setDataset(datasetRecord);
      setQuality(qualityRecord);
      setSchema(schemaRecord);
      setProfile(profileRecord);
      setMetrics(metricsRecord);
      if (schemaRecord && Object.keys(schemaRecord.columns).length > 0) {
        setEditorText(buildTemplateFromColumns(Object.keys(schemaRecord.columns)));
      }
    } finally {
      setLoading(false);
    }
  }

  async function loadEntries() {
    const result = await api.getDatasetEntries(id, {
      page: query.page,
      pageSize: query.pageSize,
      search: query.search,
      sortBy: query.sortBy || undefined,
      sortOrder: query.sortOrder,
    });
    setEntries(result);
  }

  const profileRows = useMemo(
    () => (profile ? Object.values(profile.columns).sort((a, b) => a.name.localeCompare(b.name)) : []),
    [profile],
  );

  function startCreate() {
    const columns = entries?.columns || Object.keys(schema?.columns || {});
    setEditorMode('create');
    setEditorRowId(null);
    setEditorText(buildTemplateFromColumns(columns));
    setEditorMessage(null);
  }

  function startEdit(row: DatasetEntriesResponse['items'][number]) {
    const { rowId, ...payload } = row;
    setEditorMode('edit');
    setEditorRowId(rowId);
    setEditorText(JSON.stringify(payload, null, 2));
    setEditorMessage(null);
  }

  async function saveEntry() {
    try {
      setSavingEntry(true);
      setEditorMessage(null);
      const payload = JSON.parse(editorText) as Record<string, unknown>;

      if (editorMode === 'create') {
        await api.addDatasetEntry(id, payload);
        setEditorMessage('New row added.');
      } else if (editorRowId) {
        await api.updateDatasetEntry(id, editorRowId, payload);
        setEditorMessage('Row updated.');
      }

      await Promise.all([loadEntries(), loadDetails()]);
    } catch (error) {
      setEditorMessage(error instanceof Error ? error.message : 'Unable to save row');
    } finally {
      setSavingEntry(false);
    }
  }

  async function deleteEntry(rowId: string) {
    await api.deleteDatasetEntry(id, rowId);
    await Promise.all([loadEntries(), loadDetails()]);
    setEditorMessage('Row deleted.');
  }

  if (loading && !dataset) {
    return (
      <div className="rounded-[32px] border border-slate-200 bg-white/85 p-10 text-slate-600 shadow-[0_30px_70px_rgba(15,23,42,0.10)]">
        Loading dataset details...
      </div>
    );
  }

  if (!dataset) {
    return (
      <div className="rounded-[32px] border border-slate-200 bg-white/85 p-10 text-slate-600 shadow-[0_30px_70px_rgba(15,23,42,0.10)]">
        Dataset not found.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <Link
          to="/datasets"
          className="inline-flex items-center gap-2 rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-950 hover:text-slate-950"
        >
          <ArrowLeft size={16} />
          Back to datasets
        </Link>
        <span className="rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-white">
          {dataset.name}
        </span>
      </div>

      <section className="rounded-[32px] border border-slate-200 bg-white/85 p-6 shadow-[0_30px_70px_rgba(15,23,42,0.10)]">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-cyan-100 to-teal-100 text-cyan-800">
              <Database size={26} />
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.28em] text-slate-500">Dataset detail</p>
              <h1 className="mt-2 font-display text-4xl text-slate-950">{dataset.name}</h1>
              <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
                {dataset.description || 'No description provided yet.'}
              </p>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <MiniStat label="Quality" value={`${quality?.qualityScore.toFixed(1) || '0.0'}%`} />
            <MiniStat label="Rows" value={String(quality?.metrics.totalRecords || 0)} />
            <MiniStat label="Columns" value={String(quality?.metrics.columns || 0)} />
            <MiniStat label="Anomalies" value={String(quality?.metrics.anomalyCount || 0)} />
          </div>
        </div>
      </section>

      <section className="rounded-[32px] border border-slate-200 bg-white/85 p-4 shadow-[0_30px_70px_rgba(15,23,42,0.10)]">
        <div className="flex flex-wrap gap-2">
          {(['entries', 'schema', 'profile', 'metrics', 'quality'] as TabKey[]).map((value) => (
            <button
              key={value}
              onClick={() => setTab(value)}
              className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                tab === value ? 'bg-slate-950 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {value}
            </button>
          ))}
        </div>
      </section>

      {tab === 'entries' ? (
        <section className="grid gap-6 xl:grid-cols-[1.55fr_0.95fr]">
          <div className="space-y-4 rounded-[32px] border border-slate-200 bg-white/85 p-6 shadow-[0_30px_70px_rgba(15,23,42,0.10)]">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <p className="text-xs uppercase tracking-[0.28em] text-slate-500">Entries</p>
                <h2 className="mt-2 font-display text-3xl text-slate-950">Browse and edit rows</h2>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        setQuery((current) => ({ ...current, page: 1, search }));
                      }
                    }}
                    className="input-shell pl-10"
                    placeholder="Search rows"
                  />
                </div>
                <button
                  onClick={() => setQuery((current) => ({ ...current, page: 1, search }))}
                  className="rounded-full bg-slate-950 px-4 py-2 text-sm font-semibold text-white"
                >
                  Apply
                </button>
              </div>
            </div>

            <div className="overflow-hidden rounded-[28px] border border-slate-200">
              <div className="overflow-x-auto">
                <table className="min-w-full bg-white">
                  <thead className="bg-slate-100">
                    <tr>
                      {(entries?.columns || []).map((column) => (
                        <th key={column} className="px-4 py-3 text-left text-xs uppercase tracking-[0.18em] text-slate-500">
                          <button
                            onClick={() =>
                              setQuery((current) => ({
                                ...current,
                                page: 1,
                                sortBy: column,
                                sortOrder:
                                  current.sortBy === column && current.sortOrder === 'asc' ? 'desc' : 'asc',
                              }))
                            }
                            className="inline-flex items-center gap-2 font-semibold"
                          >
                            {column}
                            {entries?.sortBy === column ? (entries.sortOrder === 'asc' ? '^' : 'v') : ''}
                          </button>
                        </th>
                      ))}
                      <th className="px-4 py-3 text-right text-xs uppercase tracking-[0.18em] text-slate-500">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(entries?.items || []).map((row) => (
                      <tr key={row.rowId} className="border-t border-slate-100">
                        {(entries?.columns || []).map((column) => (
                          <td key={column} className="max-w-xs px-4 py-3 align-top text-sm text-slate-700">
                            <div className="truncate">{formatCell(row[column])}</div>
                          </td>
                        ))}
                        <td className="px-4 py-3">
                          <div className="flex justify-end gap-2">
                            <button onClick={() => startEdit(row)} className="rounded-full border border-slate-300 p-2 text-slate-700">
                              <Pencil size={14} />
                            </button>
                            <button onClick={() => void deleteEntry(row.rowId)} className="rounded-full border border-rose-200 p-2 text-rose-700">
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-slate-600">
                Showing page {entries?.page || 1} of {entries?.totalPages || 1} with {entries?.total || 0} matching rows
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setQuery((current) => ({ ...current, page: Math.max(1, current.page - 1) }))}
                  disabled={(entries?.page || 1) <= 1}
                  className="rounded-full border border-slate-300 px-3 py-2 text-sm disabled:opacity-40"
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  onClick={() =>
                    setQuery((current) => ({
                      ...current,
                      page: Math.min(entries?.totalPages || current.page, current.page + 1),
                    }))
                  }
                  disabled={(entries?.page || 1) >= (entries?.totalPages || 1)}
                  className="rounded-full border border-slate-300 px-3 py-2 text-sm disabled:opacity-40"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-4 rounded-[32px] border border-slate-200 bg-white/85 p-6 shadow-[0_30px_70px_rgba(15,23,42,0.10)]">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-[0.28em] text-slate-500">Row editor</p>
                <h2 className="mt-2 font-display text-2xl text-slate-950">
                  {editorMode === 'create' ? 'Add new row' : 'Edit selected row'}
                </h2>
              </div>
              <button onClick={startCreate} className="inline-flex items-center gap-2 rounded-full bg-slate-950 px-4 py-2 text-sm font-semibold text-white">
                <Plus size={16} />
                New
              </button>
            </div>

            <textarea
              value={editorText}
              onChange={(event) => setEditorText(event.target.value)}
              className="min-h-[320px] w-full rounded-[24px] border border-slate-200 bg-slate-950 p-4 font-mono text-sm text-slate-100"
              spellCheck={false}
            />

            <button
              onClick={() => void saveEntry()}
              disabled={savingEntry}
              className="rounded-full bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
            >
              {savingEntry ? 'Saving...' : editorMode === 'create' ? 'Add row' : 'Save changes'}
            </button>

            {editorMessage ? (
              <div className="rounded-2xl border border-cyan-200 bg-cyan-50 px-4 py-3 text-sm text-cyan-900">
                {editorMessage}
              </div>
            ) : null}
          </div>
        </section>
      ) : null}

      {tab === 'schema' ? (
        <InfoPanel title="Schema" subtitle="Column definitions inferred from the dataset">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {Object.entries(schema?.columns || {}).map(([name, definition]) => (
              <div key={name} className="rounded-3xl border border-slate-200 bg-slate-50/80 p-4">
                <p className="font-semibold text-slate-950">{name}</p>
                <p className="mt-2 text-sm text-slate-600">Type: {definition.type}</p>
                <p className="mt-1 text-sm text-slate-600">Nullable: {definition.nullable ? 'Yes' : 'No'}</p>
              </div>
            ))}
          </div>
        </InfoPanel>
      ) : null}

      {tab === 'profile' ? (
        <InfoPanel title="Profile" subtitle="Column-level completeness and uniqueness statistics">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {profileRows.map((column) => (
              <div key={column.name} className="rounded-3xl border border-slate-200 bg-slate-50/80 p-4">
                <p className="font-semibold text-slate-950">{column.name}</p>
                <dl className="mt-3 space-y-1 text-sm text-slate-600">
                  <div>Type: {column.type}</div>
                  <div>Nulls: {column.nullCount} ({column.nullPercentage.toFixed(1)}%)</div>
                  <div>Unique: {column.uniqueCount} ({column.uniquePercentage.toFixed(1)}%)</div>
                </dl>
              </div>
            ))}
          </div>
        </InfoPanel>
      ) : null}

      {tab === 'metrics' ? (
        <InfoPanel title="Metrics" subtitle="Dataset freshness and current KPI values">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {(metrics?.metrics || []).map((metric) => (
              <MiniStat key={metric.name} label={metric.name} value={`${metric.value} ${metric.unit}`} />
            ))}
            <MiniStat label="Freshness" value={`${metrics?.freshness.freshnessMinutes || 0} min`} />
          </div>
        </InfoPanel>
      ) : null}

      {tab === 'quality' ? (
        <InfoPanel title="Quality signals" subtitle="Anomalies currently detected for this dataset">
          <div className="grid gap-4">
            {(quality?.anomalies || []).length > 0 ? (
              quality?.anomalies.map((anomaly, index) => (
                <div key={index} className="rounded-3xl border border-slate-200 bg-slate-50/80 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-semibold text-slate-950">{anomaly.columnName}</p>
                    <span className="rounded-full bg-orange-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-orange-800">
                      {anomaly.severity}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-slate-600">{anomaly.details}</p>
                </div>
              ))
            ) : (
              <div className="rounded-3xl border border-dashed border-emerald-200 bg-emerald-50 p-6 text-emerald-800">
                No active anomalies for this dataset.
              </div>
            )}
          </div>
        </InfoPanel>
      ) : null}
    </div>
  );
}

function InfoPanel({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-[32px] border border-slate-200 bg-white/85 p-6 shadow-[0_30px_70px_rgba(15,23,42,0.10)]">
      <p className="text-xs uppercase tracking-[0.28em] text-slate-500">{subtitle}</p>
      <h2 className="mt-2 font-display text-3xl text-slate-950">{title}</h2>
      <div className="mt-6">{children}</div>
    </section>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-3xl border border-slate-200 bg-slate-50/80 p-4">
      <p className="text-xs uppercase tracking-[0.18em] text-slate-500">{label}</p>
      <p className="mt-2 font-semibold text-slate-950">{value}</p>
    </div>
  );
}

function formatCell(value: unknown) {
  if (value === null || value === undefined) {
    return '-';
  }
  if (typeof value === 'object') {
    return JSON.stringify(value);
  }
  return String(value);
}

function buildTemplateFromColumns(columns: string[]) {
  return JSON.stringify(
    Object.fromEntries(columns.map((column) => [column, ''])),
    null,
    2,
  );
}
