import { randomUUID } from 'crypto';
import { DataGenerator } from '@/utils/dataGenerator';
import qualityEngine from '@/services/qualityEngine';
import rulesEngine, { QualityRule, RuleResult } from '@/services/rulesEngine';
import alertService, {
  AlertConfiguration,
  AlertEvent,
  AlertStatus,
} from '@/services/alertService';
import { RuleType, Severity } from '@/types';

export interface DataSourceRecord {
  id: string;
  name: string;
  type: string;
  description?: string;
  status: 'connected' | 'disconnected';
  active: boolean;
  config: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface DatasetRecord {
  id: string;
  name: string;
  dataSourceId: string;
  description?: string;
  tags: string[];
  active: boolean;
  createdAt: string;
  updatedAt: string;
  data: Record<string, unknown>[];
  refreshIntervalMinutes: number;
  lastRefreshedAt: string;
}

export interface RuleExecutionRecord {
  id: string;
  datasetId: string;
  executedAt: string;
  result: RuleResult;
}

export interface DatasetEntriesQuery {
  page?: number;
  pageSize?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface DatasetImportRequest {
  name: string;
  dataSourceId?: string;
  description?: string;
  sourceType: 'url' | 'text';
  url?: string;
  content?: string;
  format?: 'csv' | 'json';
}

const nowIso = () => new Date().toISOString();

const customers = DataGenerator.generateCustomers(24);
const orders = DataGenerator.generateOrders(
  80,
  customers.map((customer) => customer.id as number),
);
const products = DataGenerator.generateProducts(18);

const dataSources: DataSourceRecord[] = [
  {
    id: 'ds-postgres-demo',
    name: 'Demo PostgreSQL',
    type: 'postgres',
    description: 'Seeded PostgreSQL source for customer and order quality checks',
    status: 'connected',
    active: true,
    config: {
      host: 'localhost',
      port: 5432,
      database: 'demo_quality',
    },
    createdAt: nowIso(),
    updatedAt: nowIso(),
  },
  {
    id: 'ds-mongo-demo',
    name: 'Demo MongoDB',
    type: 'mongodb',
    description: 'Seeded MongoDB source for product telemetry checks',
    status: 'connected',
    active: true,
    config: {
      host: 'localhost',
      port: 27017,
      database: 'demo_quality',
    },
    createdAt: nowIso(),
    updatedAt: nowIso(),
  },
];

const datasets: DatasetRecord[] = [
  {
    id: 'dataset-customers',
    name: 'customers',
    dataSourceId: 'ds-postgres-demo',
    description: 'Customer master records',
    tags: ['customer', 'crm'],
    active: true,
    createdAt: nowIso(),
    updatedAt: nowIso(),
    data: customers,
    refreshIntervalMinutes: 15,
    lastRefreshedAt: new Date(Date.now() - 12 * 60 * 1000).toISOString(),
  },
  {
    id: 'dataset-orders',
    name: 'orders',
    dataSourceId: 'ds-postgres-demo',
    description: 'Customer order transactions',
    tags: ['commerce', 'orders'],
    active: true,
    createdAt: nowIso(),
    updatedAt: nowIso(),
    data: orders,
    refreshIntervalMinutes: 5,
    lastRefreshedAt: new Date(Date.now() - 6 * 60 * 1000).toISOString(),
  },
  {
    id: 'dataset-products',
    name: 'products',
    dataSourceId: 'ds-mongo-demo',
    description: 'Catalog and inventory records',
    tags: ['catalog', 'inventory'],
    active: true,
    createdAt: nowIso(),
    updatedAt: nowIso(),
    data: products,
    refreshIntervalMinutes: 30,
    lastRefreshedAt: new Date(Date.now() - 20 * 60 * 1000).toISOString(),
  },
];

const rules: QualityRule[] = [
  {
    id: 'rule-customers-email',
    name: 'Customer Email Completeness',
    type: RuleType.COMPLETENESS,
    description: 'Customer records must include an email address',
    ruleConfig: { columns: ['email'], datasetId: 'dataset-customers' },
    severity: Severity.ERROR,
    failureThreshold: 5,
    enabled: true,
  },
  {
    id: 'rule-orders-total-range',
    name: 'Order Total Range',
    type: RuleType.RANGE,
    description: 'Order totals must stay within an expected business range',
    ruleConfig: {
      datasetId: 'dataset-orders',
      column: 'total_amount',
      minValue: 0,
      maxValue: 5000,
    },
    severity: Severity.WARNING,
    failureThreshold: 2,
    enabled: true,
  },
  {
    id: 'rule-products-id-unique',
    name: 'Product ID Uniqueness',
    type: RuleType.UNIQUENESS,
    description: 'Product identifiers should be unique',
    ruleConfig: { datasetId: 'dataset-products', columns: ['id'] },
    severity: Severity.CRITICAL,
    failureThreshold: 0,
    enabled: true,
  },
];

const alerts: AlertConfiguration[] = Object.values(alertService.getAlertTemplates()).map(
  (alert) => ({
    ...alert,
    targets: {
      emails: alert.targets.emails ? [...alert.targets.emails] : undefined,
      slackChannels: alert.targets.slackChannels
        ? [...alert.targets.slackChannels]
        : undefined,
      webhooks: alert.targets.webhooks ? [...alert.targets.webhooks] : undefined,
    },
  }),
);

const alertHistory: Array<AlertEvent & { status: AlertStatus }> = [];
const ruleExecutionHistory = new Map<string, RuleExecutionRecord[]>();
const datasetRowIds = new Map<string, string[]>();

datasets.forEach((dataset) => initializeDatasetRowIds(dataset.id, dataset.data));

function requireDataset(datasetId: string): DatasetRecord {
  const dataset = datasets.find((item) => item.id === datasetId);
  if (!dataset) {
    throw new Error(`Dataset not found: ${datasetId}`);
  }
  return dataset;
}

function requireRule(ruleId: string): QualityRule {
  const rule = rules.find((item) => item.id === ruleId);
  if (!rule) {
    throw new Error(`Rule not found: ${ruleId}`);
  }
  return rule;
}

function initializeDatasetRowIds(datasetId: string, rows: Record<string, unknown>[]) {
  datasetRowIds.set(datasetId, rows.map(() => `row-${randomUUID()}`));
}

function getDatasetRowIds(datasetId: string, length: number) {
  if (!datasetRowIds.has(datasetId)) {
    initializeDatasetRowIds(datasetId, Array.from({ length }, () => ({})));
  }

  const rowIds = datasetRowIds.get(datasetId)!;
  while (rowIds.length < length) {
    rowIds.push(`row-${randomUUID()}`);
  }
  if (rowIds.length > length) {
    rowIds.length = length;
  }
  return rowIds;
}

function inferDatasetSchema(data: Record<string, unknown>[]) {
  const firstRow = data[0];
  if (!firstRow) {
    return { columns: {} };
  }

  const columns = Object.fromEntries(
    Object.entries(firstRow).map(([key, value]) => [
      key,
      {
        type: Array.isArray(value)
          ? 'array'
          : value === null
            ? 'null'
            : value instanceof Date
              ? 'date'
              : typeof value,
        nullable: data.some((row) => row[key] === null || row[key] === undefined),
      },
    ]),
  );

  return { columns };
}

function generateSeedRows(datasetName: string): Record<string, unknown>[] {
  const normalized = datasetName.trim().toLowerCase();

  if (normalized.includes('customer') || normalized.includes('user')) {
    return DataGenerator.generateCustomers(12);
  }

  if (normalized.includes('order') || normalized.includes('sale')) {
    const seedCustomers = DataGenerator.generateCustomers(10);
    return DataGenerator.generateOrders(
      20,
      seedCustomers.map((customer) => customer.id as number),
    );
  }

  if (normalized.includes('product') || normalized.includes('catalog') || normalized.includes('inventory')) {
    return DataGenerator.generateProducts(12);
  }

  if (normalized.includes('event') || normalized.includes('metric') || normalized.includes('signal')) {
    return DataGenerator.generateTimeSeries(24).map((row, index) => ({
      id: index + 1,
      ...row,
    }));
  }

  return DataGenerator.generateWithNulls(12, 0.08).map((row, index) => ({
    dataset_row_id: index + 1,
    ...row,
  }));
}

function compareValues(left: unknown, right: unknown, sortOrder: 'asc' | 'desc') {
  const leftValue = left ?? '';
  const rightValue = right ?? '';

  if (leftValue < rightValue) {
    return sortOrder === 'asc' ? -1 : 1;
  }
  if (leftValue > rightValue) {
    return sortOrder === 'asc' ? 1 : -1;
  }
  return 0;
}

function inferFormatFromName(value?: string): 'csv' | 'json' {
  return value?.toLowerCase().endsWith('.json') ? 'json' : 'csv';
}

function parseJsonContent(content: string): Record<string, unknown>[] {
  const parsed = JSON.parse(content) as unknown;

  if (Array.isArray(parsed)) {
    return parsed.map((item, index) =>
      typeof item === 'object' && item !== null
        ? (item as Record<string, unknown>)
        : { value: item, index: index + 1 },
    );
  }

  if (typeof parsed === 'object' && parsed !== null) {
    return [parsed as Record<string, unknown>];
  }

  return [{ value: parsed }];
}

function coerceValue(raw: string): unknown {
  const trimmed = raw.trim();
  if (trimmed === '' || trimmed.toLowerCase() === 'null' || trimmed.toLowerCase() === 'na' || trimmed === 'N/A') {
    return null;
  }
  if (trimmed.toLowerCase() === 'true') return true;
  if (trimmed.toLowerCase() === 'false') return false;
  const num = Number(trimmed);
  if (!isNaN(num) && trimmed !== '') return num;
  return trimmed;
}

function parseCsvContent(content: string): Record<string, unknown>[] {
  const rows: string[][] = [];
  let current = '';
  let currentRow: string[] = [];
  let inQuotes = false;

  for (let index = 0; index < content.length; index++) {
    const char = content[index];
    const nextChar = content[index + 1];

    if (char === '"') {
      if (inQuotes && nextChar === '"') {
        current += '"';
        index++;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }

    if (char === ',' && !inQuotes) {
      currentRow.push(current);
      current = '';
      continue;
    }

    if ((char === '\n' || char === '\r') && !inQuotes) {
      if (char === '\r' && nextChar === '\n') {
        index++;
      }
      currentRow.push(current);
      if (currentRow.some((cell) => cell.length > 0)) {
        rows.push(currentRow);
      }
      current = '';
      currentRow = [];
      continue;
    }

    current += char;
  }

  if (current.length > 0 || currentRow.length > 0) {
    currentRow.push(current);
    rows.push(currentRow);
  }

  if (rows.length === 0) {
    return [];
  }

  const headers = rows[0].map((header, index) => header.trim() || `column_${index + 1}`);

  return rows.slice(1).map((values) =>
    Object.fromEntries(headers.map((header, index) => [header, coerceValue(values[index] ?? '')])),
  );
}

function parseImportedContent(content: string, format: 'csv' | 'json') {
  return format === 'json' ? parseJsonContent(content) : parseCsvContent(content);
}

export const store = {
  listDataSources: () => dataSources,
  getDataSource: (id: string) => dataSources.find((item) => item.id === id) ?? null,
  createDataSource(input: Partial<DataSourceRecord>) {
    const record: DataSourceRecord = {
      id: input.id || `datasource-${randomUUID()}`,
      name: input.name || 'Untitled data source',
      type: input.type || 'unknown',
      description: input.description,
      status: 'connected',
      active: input.active ?? true,
      config: input.config ?? {},
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };
    dataSources.unshift(record);
    return record;
  },
  updateDataSource(id: string, input: Partial<DataSourceRecord>) {
    const record = this.getDataSource(id);
    if (!record) {
      return null;
    }
    Object.assign(record, input, { updatedAt: nowIso() });
    return record;
  },
  deleteDataSource(id: string) {
    const index = dataSources.findIndex((item) => item.id === id);
    if (index === -1) {
      return false;
    }
    dataSources.splice(index, 1);
    return true;
  },
  listDatasets: () => datasets.map((dataset) => ({ ...dataset, data: undefined })),
  getDataset: (id: string) => datasets.find((item) => item.id === id) ?? null,
  getDatasetSummary(id: string) {
    const dataset = this.getDataset(id);
    if (!dataset) {
      return null;
    }

    const { data, ...summary } = dataset;
    return summary;
  },
  createDataset(input: Partial<DatasetRecord>) {
    const sourceId = input.dataSourceId || dataSources[0]?.id;
    if (!sourceId) {
      throw new Error('At least one data source is required before creating datasets');
    }

    const record: DatasetRecord = {
      id: input.id || `dataset-${randomUUID()}`,
      name: input.name || 'untitled_dataset',
      dataSourceId: sourceId,
      description: input.description,
      tags: input.tags ?? [],
      active: input.active ?? true,
      createdAt: nowIso(),
      updatedAt: nowIso(),
      data:
        input.data && input.data.length > 0
          ? input.data
          : generateSeedRows(input.name || 'untitled_dataset'),
      refreshIntervalMinutes: input.refreshIntervalMinutes ?? 15,
      lastRefreshedAt: nowIso(),
    };

    datasets.unshift(record);
    initializeDatasetRowIds(record.id, record.data);
    return record;
  },
  updateDataset(id: string, input: Partial<DatasetRecord>) {
    const record = this.getDataset(id);
    if (!record) {
      return null;
    }
    Object.assign(record, input, { updatedAt: nowIso() });
    return record;
  },
  async getDatasetProfile(datasetId: string) {
    const dataset = requireDataset(datasetId);
    return qualityEngine.profileDataset(dataset.data, dataset.name);
  },
  getDatasetEntries(datasetId: string, query: DatasetEntriesQuery = {}) {
    const dataset = requireDataset(datasetId);
    const rowIds = getDatasetRowIds(datasetId, dataset.data.length);
    const {
      page = 1,
      pageSize = 10,
      search = '',
      sortBy,
      sortOrder = 'asc',
    } = query;

    const normalizedSearch = search.trim().toLowerCase();

    let rows = dataset.data.map((row, index) => ({
      rowId: rowIds[index],
      row,
    }));
    if (normalizedSearch) {
      rows = rows.filter((row) =>
        Object.values(row.row).some((value) =>
          String(value ?? '')
            .toLowerCase()
            .includes(normalizedSearch),
        ),
      );
    }

    if (sortBy) {
      rows.sort((a, b) => compareValues(a.row[sortBy], b.row[sortBy], sortOrder));
    }

    const safePageSize = Math.min(Math.max(pageSize, 1), 100);
    const safePage = Math.max(page, 1);
    const start = (safePage - 1) * safePageSize;
    const items = rows.slice(start, start + safePageSize).map(({ rowId, row }) => ({
      rowId,
      ...row,
    }));
    const columns = Array.from(
      new Set(rows.flatMap(({ row }) => Object.keys(row))),
    );

    return {
      datasetId,
      columns,
      items,
      page: safePage,
      pageSize: safePageSize,
      total: rows.length,
      totalPages: Math.max(1, Math.ceil(rows.length / safePageSize)),
      search: normalizedSearch,
      sortBy: sortBy || null,
      sortOrder,
    };
  },
  async importDataset(input: DatasetImportRequest) {
    const sourceId = input.dataSourceId || dataSources[0]?.id;
    if (!sourceId) {
      throw new Error('A data source is required before importing datasets');
    }

    let content = input.content || '';
    if (input.sourceType === 'url') {
      if (!input.url) {
        throw new Error('Import URL is required');
      }
      const response = await fetch(input.url);
      if (!response.ok) {
        throw new Error(`Failed to download dataset: ${response.status}`);
      }
      content = await response.text();
    }

    if (!content.trim()) {
      throw new Error('Imported dataset content is empty');
    }

    const format = input.format || inferFormatFromName(input.url) || 'csv';
    const rows = parseImportedContent(content, format);

    return this.createDataset({
      name: input.name,
      dataSourceId: sourceId,
      description: input.description || `Imported from ${input.sourceType}`,
      data: rows,
      tags: ['imported', format],
    });
  },
  addDatasetEntry(datasetId: string, row: Record<string, unknown>) {
    const dataset = requireDataset(datasetId);
    const rowId = `row-${randomUUID()}`;
    dataset.data.push(row);
    getDatasetRowIds(datasetId, dataset.data.length - 1).push(rowId);
    dataset.updatedAt = nowIso();
    dataset.lastRefreshedAt = nowIso();
    return { rowId, ...row };
  },
  updateDatasetEntry(datasetId: string, rowId: string, row: Record<string, unknown>) {
    const dataset = requireDataset(datasetId);
    const rowIds = getDatasetRowIds(datasetId, dataset.data.length);
    const rowIndex = rowIds.findIndex((value) => value === rowId);
    if (rowIndex === -1) {
      return null;
    }

    dataset.data[rowIndex] = row;
    dataset.updatedAt = nowIso();
    dataset.lastRefreshedAt = nowIso();
    return { rowId, ...row };
  },
  deleteDatasetEntry(datasetId: string, rowId: string) {
    const dataset = requireDataset(datasetId);
    const rowIds = getDatasetRowIds(datasetId, dataset.data.length);
    const rowIndex = rowIds.findIndex((value) => value === rowId);
    if (rowIndex === -1) {
      return false;
    }

    dataset.data.splice(rowIndex, 1);
    rowIds.splice(rowIndex, 1);
    dataset.updatedAt = nowIso();
    dataset.lastRefreshedAt = nowIso();
    return true;
  },
  async getDatasetQuality(datasetId: string) {
    const dataset = requireDataset(datasetId);
    const profile = await qualityEngine.profileDataset(dataset.data, dataset.name);
    const anomalies = await qualityEngine.detectAnomalies(dataset.data, profile);
    const qualityScore = qualityEngine.calculateQualityScore(profile, anomalies);

    return {
      datasetId: dataset.id,
      qualityScore: Number(qualityScore.toFixed(2)),
      metrics: {
        totalRecords: profile.totalRecords,
        columns: Object.keys(profile.columns).length,
        anomalyCount: anomalies.length,
        nullRateAverage:
          Object.values(profile.columns).reduce((sum, column) => sum + column.nullPercentage, 0) /
          Math.max(Object.keys(profile.columns).length, 1),
      },
      anomalies,
      lastRefreshedAt: dataset.lastRefreshedAt,
    };
  },
  getDatasetSchema(datasetId: string) {
    const dataset = requireDataset(datasetId);
    return inferDatasetSchema(dataset.data);
  },
  listRules: () => rules,
  getRule: (id: string) => rules.find((item) => item.id === id) ?? null,
  createRule(input: Partial<QualityRule>) {
    const record: QualityRule = {
      id: input.id || `rule-${randomUUID()}`,
      name: input.name || 'Untitled rule',
      type: input.type || RuleType.COMPLETENESS,
      description: input.description,
      ruleConfig: input.ruleConfig ?? {},
      severity: input.severity || Severity.WARNING,
      failureThreshold: input.failureThreshold ?? 0,
      enabled: input.enabled ?? true,
    };

    rules.unshift(record);
    return record;
  },
  updateRule(id: string, input: Partial<QualityRule>) {
    const record = this.getRule(id);
    if (!record) {
      return null;
    }
    Object.assign(record, input);
    return record;
  },
  deleteRule(id: string) {
    const index = rules.findIndex((item) => item.id === id);
    if (index === -1) {
      return false;
    }
    rules.splice(index, 1);
    ruleExecutionHistory.delete(id);
    return true;
  },
  async executeRule(ruleId: string, datasetId?: string) {
    const rule = requireRule(ruleId);
    const resolvedDatasetId =
      datasetId ||
      (typeof rule.ruleConfig.datasetId === 'string' ? rule.ruleConfig.datasetId : undefined) ||
      datasets[0]?.id;

    if (!resolvedDatasetId) {
      throw new Error(`No dataset available for rule ${rule.name}`);
    }

    const dataset = requireDataset(resolvedDatasetId);
    const result = await rulesEngine.executeRule(rule, dataset.data);
    const execution: RuleExecutionRecord = {
      id: `execution-${randomUUID()}`,
      datasetId: dataset.id,
      executedAt: nowIso(),
      result,
    };

    const history = ruleExecutionHistory.get(ruleId) ?? [];
    history.unshift(execution);
    ruleExecutionHistory.set(ruleId, history.slice(0, 20));

    return execution;
  },
  getRuleExecutions(ruleId: string) {
    return ruleExecutionHistory.get(ruleId) ?? [];
  },
  listAlerts: () => alerts,
  getAlert: (id: string) => alerts.find((item) => item.id === id) ?? null,
  createAlert(input: Partial<AlertConfiguration>) {
    const record: AlertConfiguration = {
      id: input.id || `alert-config-${randomUUID()}`,
      name: input.name || 'Untitled alert',
      description: input.description,
      condition: input.condition || 'failurePercentage > 0',
      enabled: input.enabled ?? true,
      notificationChannels: input.notificationChannels ?? ['email'],
      targets: input.targets ?? {},
      escalation: input.escalation,
      deduplication: input.deduplication ?? { enabled: true, windowMinutes: 60 },
    };

    alerts.unshift(record);
    return record;
  },
  updateAlert(id: string, input: Partial<AlertConfiguration>) {
    const record = this.getAlert(id);
    if (!record) {
      return null;
    }
    Object.assign(record, input);
    return record;
  },
  deleteAlert(id: string) {
    const index = alerts.findIndex((item) => item.id === id);
    if (index === -1) {
      return false;
    }
    alerts.splice(index, 1);
    return true;
  },
  acknowledgeAlert(id: string, acknowledgedBy: string) {
    const config = this.getAlert(id);
    if (!config) {
      return null;
    }

    const event = {
      severity: Severity.WARNING,
      alertName: config.name,
      message: `Alert acknowledged by ${acknowledgedBy}`,
      source: 'rule_failure' as const,
    };

    return alertService.triggerAlert(config, event).then((triggered) => {
      if (!triggered) {
        return null;
      }

      const status = alertService.acknowledgeAlert(triggered.id, acknowledgedBy);
      const historyRecord = { ...triggered, status };
      alertHistory.unshift(historyRecord);
      return historyRecord;
    });
  },
  getAlertHistory: () => alertHistory,
  async getDatasetMetrics(datasetId: string) {
    const dataset = requireDataset(datasetId);
    const quality = await this.getDatasetQuality(datasetId);
    const freshnessMinutes = Math.round(
      (Date.now() - new Date(dataset.lastRefreshedAt).getTime()) / (60 * 1000),
    );

    return {
      datasetId,
      metrics: [
        { name: 'qualityScore', value: quality.qualityScore, unit: 'percent' },
        { name: 'recordCount', value: quality.metrics.totalRecords, unit: 'records' },
        { name: 'anomalyCount', value: quality.metrics.anomalyCount, unit: 'count' },
      ],
      qualityScoreHistory: Array.from({ length: 7 }, (_, index) => ({
        timestamp: new Date(Date.now() - (6 - index) * 24 * 60 * 60 * 1000).toISOString(),
        score: Math.max(70, Math.min(100, quality.qualityScore - 3 + index)),
      })),
      anomalies: quality.anomalies,
      freshness: {
        freshnessMinutes,
        lastUpdate: dataset.lastRefreshedAt,
        withinSla: freshnessMinutes <= dataset.refreshIntervalMinutes * 2,
      },
    };
  },
};
