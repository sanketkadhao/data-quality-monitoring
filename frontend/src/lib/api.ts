import type {
  AlertConfiguration,
  AlertHistoryRecord,
  ApiResponse,
  DataSourceRecord,
  DatasetImportRequest,
  DatasetEntriesResponse,
  DatasetMetrics,
  DatasetProfile,
  DatasetQuality,
  DatasetRecord,
  DatasetSchema,
  QualityRule,
  RuleExecutionRecord,
} from '@/lib/types';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000';

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers || {}),
    },
    ...options,
  });

  const payload = (await response.json()) as ApiResponse<T>;

  if (!response.ok || !payload.success) {
    throw new Error(payload.error || payload.message || `Request failed: ${response.status}`);
  }

  return payload.data as T;
}

export const api = {
  listDataSources: () => request<DataSourceRecord[]>('/api/datasources'),
  createDataSource: (body: Partial<DataSourceRecord>) =>
    request<DataSourceRecord>('/api/datasources', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  testDataSource: (id: string) =>
    request<{ connected: boolean; testedAt: string }>('/api/datasources/' + id + '/test', {
      method: 'POST',
      body: JSON.stringify({}),
    }),
  listDatasets: () => request<DatasetRecord[]>('/api/datasets'),
  getDataset: (id: string) => request<DatasetRecord>(`/api/datasets/${id}`),
  importDataset: (body: DatasetImportRequest) =>
    request<DatasetRecord>('/api/datasets/import', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  createDataset: (body: Partial<DatasetRecord>) =>
    request<DatasetRecord>('/api/datasets', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  getDatasetEntries: (
    id: string,
    query: {
      page?: number;
      pageSize?: number;
      search?: string;
      sortBy?: string;
      sortOrder?: 'asc' | 'desc';
    } = {},
  ) => {
    const params = new URLSearchParams();
    if (query.page) params.set('page', String(query.page));
    if (query.pageSize) params.set('pageSize', String(query.pageSize));
    if (query.search) params.set('search', query.search);
    if (query.sortBy) params.set('sortBy', query.sortBy);
    if (query.sortOrder) params.set('sortOrder', query.sortOrder);
    return request<DatasetEntriesResponse>(
      `/api/datasets/${id}/entries${params.toString() ? `?${params.toString()}` : ''}`,
    );
  },
  getDatasetQuality: (id: string) => request<DatasetQuality>(`/api/datasets/${id}/quality`),
  getDatasetSchema: (id: string) => request<DatasetSchema>(`/api/datasets/${id}/schema`),
  getDatasetProfile: (id: string) => request<DatasetProfile>(`/api/datasets/${id}/profile`),
  getDatasetMetrics: (id: string) => request<DatasetMetrics>(`/api/metrics/${id}`),
  addDatasetEntry: (id: string, body: Record<string, unknown>) =>
    request<Record<string, unknown> & { rowId: string }>(`/api/datasets/${id}/entries`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  updateDatasetEntry: (id: string, rowId: string, body: Record<string, unknown>) =>
    request<Record<string, unknown> & { rowId: string }>(`/api/datasets/${id}/entries/${rowId}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  deleteDatasetEntry: (id: string, rowId: string) =>
    request<void>(`/api/datasets/${id}/entries/${rowId}`, {
      method: 'DELETE',
    }),
  listRules: () => request<QualityRule[]>('/api/rules'),
  createRule: (body: Partial<QualityRule>) =>
    request<QualityRule>('/api/rules', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  executeRule: (id: string, datasetId?: string) =>
    request<RuleExecutionRecord>(`/api/rules/${id}/execute`, {
      method: 'POST',
      body: JSON.stringify({ datasetId }),
    }),
  getRuleExecutions: (id: string) =>
    request<RuleExecutionRecord[]>(`/api/rules/${id}/executions`),
  listAlertConfigs: () => request<AlertConfiguration[]>('/api/alerts'),
  createAlertConfig: (body: Partial<AlertConfiguration>) =>
    request<AlertConfiguration>('/api/alerts', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  acknowledgeAlert: (id: string) =>
    request<AlertHistoryRecord>(`/api/alerts/${id}/acknowledge`, {
      method: 'POST',
      body: JSON.stringify({ acknowledgedBy: 'frontend-user' }),
    }),
  listAlertHistory: () => request<AlertHistoryRecord[]>('/api/alerts/history/all'),
};

export { API_BASE };
