-- Initialize Real-Time Data Quality Monitoring Database
-- This script runs automatically when PostgreSQL container starts

-- Create extension for TimescaleDB
CREATE EXTENSION IF NOT EXISTS timescaledb CASCADE;

-- Create schemas
CREATE SCHEMA IF NOT EXISTS dqm;

-- Create tables for DQM system
CREATE TABLE IF NOT EXISTS dqm.data_sources (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  type VARCHAR(50) NOT NULL,
  connection_details JSONB NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS dqm.datasets (
  id SERIAL PRIMARY KEY,
  data_source_id INTEGER NOT NULL REFERENCES dqm.data_sources(id),
  name VARCHAR(255) NOT NULL,
  schema_name VARCHAR(255),
  table_name VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS dqm.quality_rules (
  id SERIAL PRIMARY KEY,
  dataset_id INTEGER NOT NULL REFERENCES dqm.datasets(id),
  name VARCHAR(255) NOT NULL,
  type VARCHAR(50) NOT NULL,
  definition JSONB NOT NULL,
  enabled BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS dqm.rule_executions (
  id BIGSERIAL PRIMARY KEY,
  rule_id INTEGER NOT NULL REFERENCES dqm.quality_rules(id),
  status VARCHAR(50),
  records_checked INTEGER,
  records_passed INTEGER,
  records_failed INTEGER,
  execution_time_ms INTEGER,
  executed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create hypertable for metrics (time-series data)
CREATE TABLE IF NOT EXISTS dqm.quality_metrics (
  time TIMESTAMP NOT NULL,
  dataset_id INTEGER NOT NULL,
  metric_type VARCHAR(100) NOT NULL,
  value FLOAT NOT NULL,
  details JSONB
);

SELECT create_hypertable('dqm.quality_metrics', 'time', IF NOT EXISTS => TRUE);

CREATE TABLE IF NOT EXISTS dqm.anomalies (
  id BIGSERIAL PRIMARY KEY,
  dataset_id INTEGER NOT NULL REFERENCES dqm.datasets(id),
  column_name VARCHAR(255),
  anomaly_type VARCHAR(50),
  severity VARCHAR(20),
  score FLOAT,
  details TEXT,
  detected_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS dqm.alerts (
  id BIGSERIAL PRIMARY KEY,
  alert_name VARCHAR(255) NOT NULL,
  dataset_id INTEGER REFERENCES dqm.datasets(id),
  rule_id INTEGER REFERENCES dqm.quality_rules(id),
  severity VARCHAR(20),
  status VARCHAR(50) DEFAULT 'open',
  message TEXT,
  triggered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  acknowledged_at TIMESTAMP,
  resolved_at TIMESTAMP
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_datasets_source ON dqm.datasets(data_source_id);
CREATE INDEX IF NOT EXISTS idx_rules_dataset ON dqm.quality_rules(dataset_id);
CREATE INDEX IF NOT EXISTS idx_executions_rule ON dqm.rule_executions(rule_id);
CREATE INDEX IF NOT EXISTS idx_executions_time ON dqm.rule_executions(executed_at);
CREATE INDEX IF NOT EXISTS idx_anomalies_dataset ON dqm.anomalies(dataset_id);
CREATE INDEX IF NOT EXISTS idx_anomalies_time ON dqm.anomalies(detected_at);
CREATE INDEX IF NOT EXISTS idx_alerts_status ON dqm.alerts(status);
CREATE INDEX IF NOT EXISTS idx_alerts_time ON dqm.alerts(triggered_at);
