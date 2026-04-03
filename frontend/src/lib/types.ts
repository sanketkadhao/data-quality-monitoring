export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  count?: number;
}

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
  refreshIntervalMinutes: number;
  lastRefreshedAt: string;
}

export interface DatasetSchema {
  columns: Record<
    string,
    {
      type: string;
      nullable: boolean;
    }
  >;
}

export interface DatasetProfile {
  datasetName: string;
  totalRecords: number;
  timestamp: string;
  recordSize: number;
  columns: Record<
    string,
    {
      name: string;
      type: string;
      count: number;
      nullCount: number;
      nullPercentage: number;
      uniqueCount: number;
      uniquePercentage: number;
      min?: number;
      max?: number;
      mean?: number;
      median?: number;
      stdDev?: number;
      minLength?: number;
      maxLength?: number;
      avgLength?: number;
    }
  >;
}

export interface DatasetEntriesResponse {
  datasetId: string;
  columns: string[];
  items: Array<{ rowId: string } & Record<string, unknown>>;
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  search: string;
  sortBy: string | null;
  sortOrder: 'asc' | 'desc';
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

export interface DatasetQuality {
  datasetId: string;
  qualityScore: number;
  metrics: {
    totalRecords: number;
    columns: number;
    anomalyCount: number;
    nullRateAverage: number;
  };
  anomalies: Array<{
    columnName: string;
    type: string;
    severity: string;
    score: number;
    details: string;
  }>;
  lastRefreshedAt: string;
}

export interface QualityRule {
  id: string;
  name: string;
  type: string;
  description?: string;
  ruleConfig: Record<string, unknown>;
  severity: string;
  failureThreshold: number;
  enabled: boolean;
}

export interface RuleExecutionRecord {
  id: string;
  datasetId: string;
  executedAt: string;
  result: {
    ruleId: string;
    ruleName: string;
    status: 'passed' | 'failed' | 'error';
    recordsChecked: number;
    recordsPassed: number;
    recordsFailed: number;
    failurePercentage: number;
    executionTimeMs: number;
    details?: string;
  };
}

export interface AlertConfiguration {
  id: string;
  name: string;
  description?: string;
  condition: string;
  enabled: boolean;
  notificationChannels: string[];
  targets: {
    emails?: string[];
    slackChannels?: string[];
    webhooks?: string[];
  };
}

export interface AlertHistoryRecord {
  id: string;
  alertId: string;
  alertName: string;
  severity: string;
  message: string;
  triggeredAt: string;
  status: {
    status: 'open' | 'acknowledged' | 'resolved' | 'snoozed';
    acknowledgedAt?: string;
    acknowledgedBy?: string;
    resolvedAt?: string;
    snoozedUntil?: string;
  };
  source: string;
}

export interface DatasetMetrics {
  datasetId: string;
  metrics: Array<{
    name: string;
    value: number;
    unit: string;
  }>;
  qualityScoreHistory: Array<{
    timestamp: string;
    score: number;
  }>;
  anomalies: Array<{
    columnName: string;
    type: string;
    severity: string;
    score: number;
    details: string;
  }>;
  freshness: {
    freshnessMinutes: number;
    lastUpdate: string;
    withinSla: boolean;
  };
}
