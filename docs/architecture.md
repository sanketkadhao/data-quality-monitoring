# Architecture Overview

## System Design

The Advanced Real-Time Data Quality Monitoring System is built with a modular, scalable architecture designed to handle enterprise-grade data quality monitoring across multiple sources.

## High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         Frontend (React)                         │
│  Dashboard | Rule Builder | Alert Manager | Metrics Visualizer │
└──────────────────────┬──────────────────────────────────────────┘
                       │
                       │ HTTP/WebSocket
                       ↓
┌──────────────────────────────────────────────────────────────────┐
│                      API Gateway (Express)                        │
│  Authentication | Request Validation | Rate Limiting | Routing   │
└──────────────────────────────────────────────────────────────────┘
                       │
       ┌───────────────┼───────────────┐
       │               │               │
       ↓               ↓               ↓
┌─────────────┐ ┌───────────────┐ ┌──────────────┐
│   Services  │ │   Database    │ │   Cache/     │
│             │ │   (Postgres)  │ │   Redis      │
│ - Quality   │ │ + TimescaleDB │ │              │
│ - Rules     │ │               │ │ - Sessions   │
│ - Alerts    │ │ - Entities    │ │ - Real-time  │
│ - Metrics   │ │ - Rules       │ │ - Queues     │
│ - Collect   │ │ - Alerts      │ │              │
└─────────────┘ │ - Metrics     │ └──────────────┘
       │        │ - History     │
       │        └───────────────┘
       │               │
       └───────────────┼──────────────────────────┐
                       │                          │
                       ↓                          ↓
            ┌──────────────────┐      ┌──────────────────┐
            │ Data Connectors  │      │ Monitoring/      │
            │                  │      │ Observability    │
            │ - PostgreSQL     │      │                  │
            │ - MySQL          │      │ - Prometheus     │
            │ - MongoDB        │      │ - Grafana        │
            │ - BigQuery       │      │ - Logs/Traces    │
            │ - Snowflake      │      │                  │
            │ - Redshift       │      └──────────────────┘
            └──────────────────┘
                       │
           ┌───────────┼───────────┐
           │           │           │
           ↓           ↓           ↓
        [Your Databases & Data Warehouses]
```

## Component Architecture

### 1. Backend Services Layer

#### Express API Server
- **Port**: 3000
- **Purpose**: RESTful API endpoint and WebSocket server
- **Features**:
  - Request routing and handling
  - Middleware pipeline (auth, logging, validation)
  - WebSocket support for real-time updates
  - Metric collection

#### Services
Modular business logic layer:

```
services/
├── dataCollectorService     # Orchestrate data ingestion
├── qualityEngine            # Execute quality checks
├── rulesEngine              # Rule evaluation and management
├── alertService             # Alert creation and routing
├── metricsService           # Metrics collection and aggregation
├── notificationService      # Multi-channel notifications
└── dataSourceService        # Data source configuration
```

#### Data Source Connectors
Abstracted interfaces for connecting to various data sources:

```
connectors/
├── base.ts                  # Abstract base classes
│   ├── DataSourceConnector
│   ├── SQLDataSourceConnector
│   ├── NoSQLDataSourceConnector
│   └── ConnectorFactory
├── postgresConnector.ts     # PostgreSQL
├── mysqlConnector.ts        # MySQL
├── mongoConnector.ts        # MongoDB
├── bigqueryConnector.ts     # Google BigQuery
├── snowflakeConnector.ts    # Snowflake
└── redshiftConnector.ts     # AWS Redshift
```

**Base Connector Interface:**
```typescript
abstract class DataSourceConnector {
  abstract connect(): Promise<void>;
  abstract getSchema(table: string): Promise<any>;
  abstract listTables(): Promise<string[]>;
  abstract fetchData(table: string, options?: any): Promise<any[]>;
  abstract getRowCount(table: string): Promise<number>;
  abstract testConnection(): Promise<boolean>;
}
```

### 2. Quality Engine

The quality engine is responsible for detecting data quality issues:

```
Quality Checks:
├── Schema Validation
│   ├── Column type checking
│   ├── Null constraints
│   └── Schema drift detection
├── Statistical Anomaly Detection
│   ├── Z-score method
│   ├── IQR (Interquartile Range)
│   └── Isolation Forest (future)
├── Custom Rules
│   ├── SQL-based rules
│   └── JavaScript expressions
├── Completeness Checks
│   ├── Missing values
│   ├── Null percentage
│   └── Required fields
└── Uniqueness Checks
    ├── Duplicate detection
    └── Primary key validation
```

### 3. Rules Engine

Flexible rule definition and execution:

**Rule Types:**
- `schema_validation`: Check column existence and types
- `completeness`: Verify data completeness
- `uniqueness`: Detect duplicates
- `range`: Numeric value range checks
- `custom_sql`: SQL-based rules
- `custom_js`: JavaScript expressions
- `statistical`: Statistical anomaly detection

**Rule Configuration:**
```json
{
  "name": "Rule Name",
  "type": "schema_validation",
  "ruleConfig": {
    "requiredColumns": ["id", "email"],
    "columnTypes": { "id": "integer" }
  },
  "severity": "error",
  "failureThreshold": 0.0
}
```

### 4. Database Layer

#### PostgreSQL + TimescaleDB
**Primary database** for configuration, metadata, and metrics:

```
Tables:
├── User                     # Users and roles
├── DataSource              # Connection configurations
├── Dataset                 # Tables being monitored
├── SchemaChange            # Schema change history
├── QualityRule             # Rule definitions
├── RuleExecution           # Rule execution history
├── DQMetric                # Time-series quality metrics
├── ProfileSnapshot         # Data profiles over time
├── AnomalyScore            # Detected anomalies
├── Alert                   # Alert configurations
├── TriggeredAlert          # Alert instances
├── Notification            # Sent notifications
└── AuditLog                # Compliance logging
```

#### TimescaleDB Extension
- Purpose: Optimize time-series data storage
- Tables: `DQMetric`, `ProfileSnapshot`
- Benefits:
  - Automatic partitioning by time
  - Compression of old data
  - Efficient time-range queries
  - High-performance aggregations

### 5. Real-Time Features

#### WebSocket Server (Socket.io)
- **Connections**: Live dashboard updates
- **Events**:
  - `quality-update`: Real-time metric updates
  - `alert-triggered`: New alert notifications
  - `anomaly-detected`: Anomaly detections
  - `rule-executed`: Rule execution results

#### Redis Cache
- **Session storage**: User sessions
- **Real-time data**: Current metric values
- **Job queue**: Alert jobs, rule executions
- **Rate limiting**: API request limits

### 6. Alerting System

```
Quality Issue Detected
        ↓
Alert Engine
├── Check Alert Rules
├── Evaluate Conditions
└── Create TriggeredAlert
        ↓
Notification Router
├── Route to channels
└── Create Notifications
        ↓
Multi-Channel Delivery
├── Email (SMTP)
├── Slack (Webhooks)
├── Teams (Webhooks)
└── Custom Webhooks
        ↓
Tracking
├── Delivery status
├── Retry logic
└── History
```

### 7. Observability

#### Prometheus Metrics
Custom metrics for monitoring:
- `http_request_duration_seconds`: API latency
- `rule_execution_duration_seconds`: Rule performance
- `records_processed_total`: Data volume processed
- `data_quality_score`: Quality metrics by dataset
- `anomalies_detected_total`: Anomaly counts
- `alerts_triggered_total`: Alert triggers

#### Logging
- **Logger**: Winston
- **Format**: Structured JSON
- **Output**: Console, file, rotating files
- **Levels**: debug, info, warn, error

#### Grafana Dashboards
- Real-time quality metrics
- Rule execution performance
- System health and availability
- Data source connectivity

## Data Flow

### Quality Check Execution

```
1. Trigger
   └─ Manual execution, scheduled, or event-driven

2. Data Collection
   └─ Connector.fetchData() from source

3. Quality Analysis
   ├─ Schema validation
   ├─ Anomaly detection
   ├─ Custom rule evaluation
   └─ Metric calculation

4. Results Processing
   ├─ Store metrics in TimescaleDB
   ├─ Detect anomalies
   └─ Evaluate alert conditions

5. Alert Generation
   ├─ Create TriggeredAlert
   ├─ Route to notification channels
   └─ Track delivery

6. Real-time Update
   ├─ WebSocket push to connected clients
   ├─ Update dashboard metrics
   └─ Send notifications
```

### Schema Drift Detection

```
1. Fetch Current Schema
   └─ Connector.getSchema(table)

2. Compare with Previous
   ├─ New columns added
   ├─ Columns removed
   ├─ Type changes
   └─ Nullable changes

3. Record Changes
   └─ SchemaChange table

4. Alert if Enabled
   └─ Create alert for drift
```

### Anomaly Detection

```
1. Fetch Recent Data
   └─ Last N records from target table

2. Calculate Statistics
   ├─ Mean, StdDev, IQR
   ├─ Min, Max, Quartiles
   └─ Distribution analysis

3. Score Values
   ├─ Z-score: (value - mean) / stdDev
   ├─ IQR: Check if outside Q1-1.5*IQR, Q3+1.5*IQR
   └─ Isolation Forest (future)

4. Store Anomalies
   ├─ AnomalyScore table
   ├─ Alert if threshold exceeded
   └─ Track severity
```

## API Architecture

### RESTful Endpoints

```
Health & Status
  GET /health                          Health check
  GET /health/ready                    Readiness probe
  GET /health/live                     Liveness probe
  GET /metrics                         Prometheus metrics

Data Sources
  GET  /api/datasources                List
  POST /api/datasources                Create
  GET  /api/datasources/:id            Get
  PUT  /api/datasources/:id            Update
  DELETE /api/datasources/:id          Delete
  POST /api/datasources/:id/test       Test connection

Datasets
  GET  /api/datasets                   List
  POST /api/datasets                   Create
  GET  /api/datasets/:id               Get
  GET  /api/datasets/:id/quality       Get metrics
  GET  /api/datasets/:id/schema        Get schema
  GET  /api/datasets/:id/profile       Get profile

Rules
  GET  /api/rules                      List
  POST /api/rules                      Create
  GET  /api/rules/:id                  Get
  PUT  /api/rules/:id                  Update
  DELETE /api/rules/:id                Delete
  POST /api/rules/:id/execute          Execute
  GET  /api/rules/:id/executions       History

Alerts
  GET  /api/alerts                     List
  POST /api/alerts                     Create
  GET  /api/alerts/:id                 Get
  POST /api/alerts/:id/acknowledge     Acknowledge
  GET  /api/alerts/history/all         History

Metrics
  GET  /api/metrics/:datasetId         Get metrics
  GET  /api/metrics/:datasetId/quality-score  Quality score
  GET  /api/metrics/:datasetId/anomalies     Anomalies
  GET  /api/metrics/:datasetId/freshness     Freshness
```

### Request/Response Format

**Standard Request:**
```json
{
  "name": "Example",
  "description": "Description",
  "config": {
    "key": "value"
  }
}
```

**Standard Response:**
```json
{
  "success": true,
  "data": { },
  "message": "Operation successful"
}
```

**Error Response:**
```json
{
  "success": false,
  "error": "Error message",
  "message": "Detailed message"
}
```

## Scalability Considerations

### Horizontal Scaling
- **Stateless API servers**: Run multiple instances behind load balancer
- **Database CPU/Memory**: Increase PostgreSQL resources
- **Redis cluster**: Multiple Redis for caching layer
- **Queue workers**: Separate workers for async jobs

### Vertical Scaling
- Increase Node.js heap size
- Increase database connection pool
- Optimize queries with indexes

### Performance Optimization
- Connection pooling at database
- Caching frequent queries in Redis
- Batch processing large datasets
- Incremental rule evaluation
- Partitioning metrics by time

## Deployment Scenarios

### Development
- Docker Compose with all services
- Hot reload for code changes
- Debug logging enabled

### Staging
- Docker Compose or single Kubernetes node
- Full feature testing
- Performance benchmarking

### Production
- Kubernetes cluster
- Multiple replicas of API servers
- Dedicated databases and caches
- Monitoring and auto-scaling
- Backup and disaster recovery

## Security Considerations

### Authentication
- JWT tokens for API
- Credential encryption in database
- Secure credential storage in .env (not in code)

### Authorization
- Role-based access control (RBAC)
- User/Role/Permission model
- Dataset/Rule access control

### Data Protection
- Encrypt credentials at rest
- HTTPS for all communications
- SQL injection prevention (parameterized queries)
- Rate limiting on API endpoints

### Compliance
- Audit logging of all actions
- Data retention policies
- GDPR/HIPAA considerations
- Encryption options

## Technology Rationale

| Component | Choice | Rationale |
|-----------|--------|-----------|
| Runtime | Node.js | Fast, event-driven, JavaScript ecosystem |
| Language | TypeScript | Type safety, better tooling, maintainability |
| Framework | Express | Lightweight, flexible, mature ecosystem |
| Database | PostgreSQL | ACID compliance, advanced features, JSON support |
| Extension | TimescaleDB | Time-series optimization, built on PostgreSQL |
| Cache | Redis | Fast in-memory cache, pub/sub, queues |
| ORM | Prisma | Type-safe, migrations, developer experience |
| Validation | Zod | Runtime validation, TypeScript integration |
| Logging | Winston | Structured logging, multiple transports |
| Metrics | Prometheus | Industry standard, excellent for time-series |
| Frontend | React | Component-based, large ecosystem, WebSocket lib |

## Future Enhancements

### Phase 2
- Advanced ML-based anomaly detection
- Data lineage tracking across systems
- Fine-grained access control

### Phase 3
- Custom metrics DSL
- Integration with data catalogs
- Advanced visualization

### Phase 4
- Multi-cloud support
- GraphQL API
- Real-time streaming pipelines

## Monitoring and Observability Strategy

### Key Performance Indicators (KPIs)
- API response time (p50, p95, p99)
- Rule execution duration
- Data quality score trends
- Alert resolution time
- System uptime percentage

### Dashboards
- **System Health**: CPU, memory, disk, network
- **API Performance**: Request rates, latencies, errors
- **Rule Execution**: Success rate, duration, failures
- **Data Quality**: Quality scores, anomalies detected
- **Alerts**: Triggered alerts, resolution times

### Alerting
- High API latency (>1000ms)
- Database connection pool exhaustion
- Rule execution failures
- Data source connectivity issues
- Disk space low

## Resource Requirements

### Minimum (Development)
- API: 1 CPU, 2GB RAM
- Database: 2 CPU, 4GB RAM
- Cache: 1 CPU, 1GB RAM
- Total: 4 CPU, 7GB RAM

### Recommended (Production)
- API: 4 CPU, 8GB RAM (multiple replicas)
- Database: 8 CPU, 32GB RAM
- Cache: 2 CPU, 8GB RAM
- Total: 14+ CPU, 48+ GB RAM

---

For detailed deployment instructions, see [SETUP.md](./SETUP.md)
For API documentation, see [docs/api.md](./docs/api.md)
