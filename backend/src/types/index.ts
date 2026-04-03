// Common types and interfaces
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

export interface DataSourceCredentials {
  host?: string;
  port?: number;
  username?: string;
  password?: string;
  database?: string;
  url?: string;
  projectId?: string;
  [key: string]: unknown;
}

export interface QualityRuleConfig {
  type: string;
  [key: string]: unknown;
}

export interface MessagePayload {
  type: string;
  data: unknown;
  timestamp?: Date;
}

export enum RuleType {
  SCHEMA_VALIDATION = 'schema_validation',
  COMPLETENESS = 'completeness',
  UNIQUENESS = 'uniqueness',
  RANGE = 'range',
  CUSTOM_SQL = 'custom_sql',
  CUSTOM_JS = 'custom_js',
  STATISTICAL = 'statistical',
}

export enum Severity {
  INFO = 'info',
  WARNING = 'warning',
  ERROR = 'error',
  CRITICAL = 'critical',
}

export enum AlertStatus {
  OPEN = 'open',
  ACKNOWLEDGED = 'acknowledged',
  RESOLVED = 'resolved',
  DISMISSED = 'dismissed',
}

export enum NotificationChannel {
  EMAIL = 'email',
  SLACK = 'slack',
  WEBHOOK = 'webhook',
  TEAMS = 'teams',
}
