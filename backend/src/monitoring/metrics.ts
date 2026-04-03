import * as promClient from 'prom-client';

// Create a Registry
export const register = new promClient.Registry();

// Default metrics (CPU, memory, etc.)
promClient.collectDefaultMetrics({ register });

// Custom metrics for DQM
export const httpRequestDuration = new promClient.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status_code'],
  registers: [register],
});

export const ruleExecutionDuration = new promClient.Histogram({
  name: 'rule_execution_duration_seconds',
  help: 'Duration of quality rule execution in seconds',
  labelNames: ['rule_name', 'dataset_name', 'status'],
  registers: [register],
});

export const recordsProcessed = new promClient.Counter({
  name: 'records_processed_total',
  help: 'Total number of records processed',
  labelNames: ['dataset_name', 'source_type'],
  registers: [register],
});

export const qualityScore = new promClient.Gauge({
  name: 'data_quality_score',
  help: 'Current data quality score for datasets',
  labelNames: ['dataset_name', 'metric_type'],
  registers: [register],
});

export const anomaliesDetected = new promClient.Counter({
  name: 'anomalies_detected_total',
  help: 'Total number of anomalies detected',
  labelNames: ['dataset_name', 'anomaly_type', 'severity'],
  registers: [register],
});

export const alertsTriggered = new promClient.Counter({
  name: 'alerts_triggered_total',
  help: 'Total number of alerts triggered',
  labelNames: ['alert_name', 'severity'],
  registers: [register],
});

export const activeConnections = new promClient.Gauge({
  name: 'active_database_connections',
  help: 'Number of active database connections',
  labelNames: ['datasource_type'],
  registers: [register],
});

export const dataSourceHealth = new promClient.Gauge({
  name: 'datasource_health_status',
  help: 'Health status of data sources (1=healthy, 0=unhealthy)',
  labelNames: ['datasource_name', 'datasource_type'],
  registers: [register],
});
