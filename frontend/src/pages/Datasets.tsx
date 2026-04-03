import { useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Database, FileUp, Import, Layers3, RefreshCw } from 'lucide-react';
import { api } from '@/lib/api';
import type { DataSourceRecord, DatasetQuality, DatasetRecord } from '@/lib/types';

const emptyCreateForm = {
  name: '',
  description: '',
  dataSourceId: '',
};

const emptyImportForm = {
  name: '',
  description: '',
  dataSourceId: '',
  url: '',
  format: 'csv' as 'csv' | 'json',
  content: '',
  fileName: '',
};

export default function Datasets() {
  const [datasets, setDatasets] = useState<DatasetRecord[]>([]);
  const [sources, setSources] = useState<DataSourceRecord[]>([]);
  const [qualities, setQualities] = useState<Record<string, DatasetQuality>>({});
  const [createForm, setCreateForm] = useState(emptyCreateForm);
  const [importForm, setImportForm] = useState(emptyImportForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [importing, setImporting] = useState(false);
  const [refreshingId, setRefreshingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    void load();
  }, []);

  async function load() {
    setLoading(true);
    try {
      const [datasetRecords, sourceRecords] = await Promise.all([
        api.listDatasets(),
        api.listDataSources(),
      ]);
      setDatasets(datasetRecords);
      setSources(sourceRecords);

      const defaultSourceId = sourceRecords[0]?.id || '';
      setCreateForm((current) => ({
        ...current,
        dataSourceId: current.dataSourceId || defaultSourceId,
      }));
      setImportForm((current) => ({
        ...current,
        dataSourceId: current.dataSourceId || defaultSourceId,
      }));

      const qualityEntries = await Promise.all(
        datasetRecords.map(async (dataset) => [dataset.id, await api.getDatasetQuality(dataset.id)] as const),
      );
      setQualities(Object.fromEntries(qualityEntries));
    } finally {
      setLoading(false);
    }
  }

  async function createDataset(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      await api.createDataset({
        name: createForm.name,
        description: createForm.description,
        dataSourceId: createForm.dataSourceId,
        tags: [],
      });
      setCreateForm((current) => ({ ...emptyCreateForm, dataSourceId: current.dataSourceId }));
      setFeedback('Dataset created with starter sample rows.');
      await load();
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : 'Failed to create dataset');
    } finally {
      setSaving(false);
    }
  }

  async function importDataset(event: FormEvent) {
    event.preventDefault();
    setImporting(true);
    setFeedback(null);
    try {
      const sourceType = importForm.content ? 'text' : 'url';
      await api.importDataset({
        name: importForm.name,
        description: importForm.description,
        dataSourceId: importForm.dataSourceId,
        sourceType,
        url: sourceType === 'url' ? importForm.url : undefined,
        content: sourceType === 'text' ? importForm.content : undefined,
        format: importForm.format,
      });
      setImportForm((current) => ({
        ...emptyImportForm,
        dataSourceId: current.dataSourceId,
      }));
      setFeedback('Dataset imported successfully. You can inspect and edit it from the details page.');
      await load();
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : 'Failed to import dataset');
    } finally {
      setImporting(false);
    }
  }

  async function refreshQuality(datasetId: string) {
    setRefreshingId(datasetId);
    try {
      const quality = await api.getDatasetQuality(datasetId);
      setQualities((current) => ({ ...current, [datasetId]: quality }));
    } finally {
      setRefreshingId(null);
    }
  }

  async function onFilePicked(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    const content = await file.text();
    setImportForm((current) => ({
      ...current,
      name: current.name || file.name.replace(/\.[^.]+$/, ''),
      content,
      fileName: file.name,
      format: file.name.toLowerCase().endsWith('.json') ? 'json' : 'csv',
    }));
    event.target.value = '';
  }

  return (
    <div className="space-y-6">
      <section className="grid gap-6 xl:grid-cols-2">
        <form onSubmit={createDataset} className="rounded-[32px] border border-slate-200 bg-white/85 p-6 shadow-[0_30px_70px_rgba(15,23,42,0.10)]">
          <p className="text-xs uppercase tracking-[0.28em] text-slate-500">Create dataset</p>
          <h2 className="mt-2 font-display text-3xl text-slate-950">Start with generated sample data</h2>

          <div className="mt-6 space-y-4">
            <Field label="Dataset name">
              <input
                value={createForm.name}
                onChange={(event) => setCreateForm((current) => ({ ...current, name: event.target.value }))}
                className="input-shell"
                placeholder="customer_events"
                required
              />
            </Field>

            <Field label="Source">
              <select
                value={createForm.dataSourceId}
                onChange={(event) => setCreateForm((current) => ({ ...current, dataSourceId: event.target.value }))}
                className="input-shell"
                required
              >
                <option value="" disabled>Select a source...</option>
                {sources.map((source) => (
                  <option key={source.id} value={source.id}>
                    {source.name}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Description">
              <textarea
                value={createForm.description}
                onChange={(event) => setCreateForm((current) => ({ ...current, description: event.target.value }))}
                className="input-shell min-h-28 resize-none"
                placeholder="What this dataset represents and why it matters."
              />
            </Field>
          </div>

          <div className="mt-6 flex gap-3">
            <button
              type="submit"
              disabled={saving || !sources.length}
              className="rounded-full bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
            >
              {saving ? 'Creating...' : 'Create dataset'}
            </button>
          </div>
        </form>

        <form onSubmit={importDataset} className="rounded-[32px] border border-slate-200 bg-white/85 p-6 shadow-[0_30px_70px_rgba(15,23,42,0.10)]">
          <p className="text-xs uppercase tracking-[0.28em] text-slate-500">Import dataset</p>
          <h2 className="mt-2 font-display text-3xl text-slate-950">Bring in Kaggle, CSV, or JSON data</h2>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            Use a public direct-download URL, or upload the CSV/JSON file you downloaded from Kaggle or another platform.
          </p>

          <div className="mt-6 space-y-4">
            <Field label="Dataset name">
              <input
                value={importForm.name}
                onChange={(event) => setImportForm((current) => ({ ...current, name: event.target.value }))}
                className="input-shell"
                placeholder="kaggle_customer_churn"
                required
              />
            </Field>

            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Source">
                <select
                  value={importForm.dataSourceId}
                  onChange={(event) => setImportForm((current) => ({ ...current, dataSourceId: event.target.value }))}
                  className="input-shell"
                  required
                >
                  <option value="" disabled>Select a source...</option>
                  {sources.map((source) => (
                    <option key={source.id} value={source.id}>
                      {source.name}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="Format">
                <select
                  value={importForm.format}
                  onChange={(event) =>
                    setImportForm((current) => ({
                      ...current,
                      format: event.target.value as 'csv' | 'json',
                    }))
                  }
                  className="input-shell"
                >
                  <option value="csv">CSV</option>
                  <option value="json">JSON</option>
                </select>
              </Field>
            </div>

            <Field label="Public URL">
              <input
                value={importForm.url}
                onChange={(event) => setImportForm((current) => ({ ...current, url: event.target.value }))}
                className="input-shell"
                placeholder="https://.../dataset.csv"
              />
            </Field>

            <Field label="Or upload file">
              <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-4 text-sm text-slate-600 hover:border-slate-950 hover:text-slate-950">
                <FileUp size={18} />
                <span>{importForm.fileName || 'Choose a CSV or JSON file'}</span>
                <input type="file" accept=".csv,.json,application/json,text/csv" onChange={onFilePicked} className="hidden" />
              </label>
            </Field>

            <Field label="Description">
              <textarea
                value={importForm.description}
                onChange={(event) => setImportForm((current) => ({ ...current, description: event.target.value }))}
                className="input-shell min-h-24 resize-none"
                placeholder="Imported benchmark dataset for quality analysis."
              />
            </Field>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={importing || (!importForm.url && !importForm.content)}
              className="inline-flex items-center gap-2 rounded-full bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
            >
              <Import size={16} />
              {importing ? 'Importing...' : 'Import dataset'}
            </button>
            <button
              type="button"
              onClick={() => void load()}
              className="rounded-full border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:border-slate-950 hover:text-slate-950"
            >
              Reload
            </button>
          </div>
        </form>
      </section>

      {feedback ? (
        <div className="rounded-[28px] border border-cyan-200 bg-cyan-50 px-5 py-4 text-sm text-cyan-900">
          {feedback}
        </div>
      ) : null}

      <section className="rounded-[32px] border border-slate-200 bg-white/85 p-6 shadow-[0_30px_70px_rgba(15,23,42,0.10)]">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.28em] text-slate-500">Quality inventory</p>
            <h3 className="mt-2 font-display text-3xl text-slate-950">Datasets in watch mode</h3>
          </div>
          <div className="rounded-full bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700">
            {datasets.length} datasets
          </div>
        </div>

        <div className="mt-6 grid gap-4">
          {loading ? (
            <div className="rounded-[28px] border border-dashed border-slate-300 p-8 text-center text-slate-500">Loading datasets...</div>
          ) : (
            datasets.map((dataset) => {
              const quality = qualities[dataset.id];
              const source = sources.find((item) => item.id === dataset.dataSourceId);
              const qualityScore = quality?.qualityScore ?? 0;

              return (
                <article key={dataset.id} className="rounded-[28px] border border-slate-200 bg-slate-50/80 p-5">
                  <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                    <div className="flex items-start gap-4">
                      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-100 to-lime-100 text-emerald-700">
                        <Database size={22} />
                      </div>
                      <div>
                        <h4 className="font-semibold text-slate-950">{dataset.name}</h4>
                        <p className="mt-1 text-sm text-slate-500">
                          Source: {source?.name || dataset.dataSourceId}
                        </p>
                        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
                          {dataset.description || 'No description provided yet.'}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/datasets/${dataset.id}`}
                        className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-slate-950 hover:text-slate-950"
                      >
                        <Layers3 size={16} />
                        Open details
                      </Link>
                      <button
                        onClick={() => void refreshQuality(dataset.id)}
                        disabled={refreshingId === dataset.id}
                        className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-950 hover:text-white disabled:opacity-60"
                      >
                        {refreshingId === dataset.id ? <RefreshCw size={16} className="animate-spin" /> : <Layers3 size={16} />}
                        Refresh quality
                      </button>
                    </div>
                  </div>

                  <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <Metric label="Quality score" value={`${qualityScore.toFixed(1)}%`} />
                    <Metric label="Records" value={formatCompact(quality?.metrics.totalRecords || 0)} />
                    <Metric label="Anomalies" value={String(quality?.metrics.anomalyCount || 0)} />
                    <Metric label="Last refresh" value={formatTime(dataset.lastRefreshedAt)} />
                  </div>

                  <div className="mt-5 h-3 overflow-hidden rounded-full bg-slate-200">
                    <div
                      className={`h-full rounded-full ${
                        qualityScore >= 90 ? 'bg-emerald-500' : qualityScore >= 75 ? 'bg-amber-500' : 'bg-rose-500'
                      }`}
                      style={{ width: `${Math.max(qualityScore, 3)}%` }}
                    />
                  </div>
                </article>
              );
            })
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

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-white px-4 py-3 shadow-sm">
      <p className="text-xs uppercase tracking-[0.18em] text-slate-500">{label}</p>
      <p className="mt-2 font-semibold text-slate-950">{value}</p>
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
