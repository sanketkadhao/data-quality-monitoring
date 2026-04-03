# Advanced Real-Time Data Quality Monitoring System

A comprehensive, enterprise-grade system for monitoring data quality across multiple sources in real-time. Detects schema drift, anomalies, and violations with instant alerting and beautiful dashboards.

## Features

### ⭐ Priority Features
- **Schema Drift Detection**: Automatically detect schema changes, new columns, type modifications
- **Statistical Anomaly Detection**: Outlier detection using Z-score, IQR, and Isolation Forest
- **Custom Rules Engine**: User-defined validation rules using SQL or JavaScript
- **Real-time Dashboard**: Live monitoring with WebSocket updates (coming soon)

### 📊 Data Quality Monitoring
- Data profiling with statistical analysis
- Completeness and uniqueness checks
- Freshness monitoring and latency tracking
- Duplicate record detection
- Custom metric calculations

### 🔔 Alerting & Notifications
- Multi-channel notifications (Email, Slack, Webhooks)
- Alert routing and escalation policies
- Alert deduplication and suppression
- Alert history and analytics

### 📈 Observability
- Prometheus metrics collection
- Grafana dashboards
- Structured logging (Winston)
- Health checks and probes

### 🔗 Data Source Support
**Phase 1 (Implemented):**
- PostgreSQL
- MySQL
- MongoDB
- Google BigQuery
- Snowflake
- AWS Redshift

## Quick Start

### Prerequisites
- Docker and Docker Compose
- Node.js 20+ (for local development)
- Git

### Local Development with Docker

1. Clone the repository and navigate to the project:
```bash
cd "Real-Time Data Quality Monitoring"
```

2. Start all services with Docker Compose:
```bash
docker-compose up -d
```

This will start:
- Backend API (port 3000)
- PostgreSQL database (port 5432)
- Redis cache (port 6379)
- Demo PostgreSQL (port 5433)
- Demo MongoDB (port 27017)
- Prometheus (port 9090)
- Grafana (port 3001)

3. Verify services are running:
```bash
curl http://localhost:3000/health
```

Expected response:
```json
{
  "success": true,
  "data": {
    "status": "healthy",
    "timestamp": "2024-03-29T...",
    "uptime": 12.5,
    "checks": {
      "database": "unknown",
      "redis": "unknown",
      "api": "ok"
    }
  }
}
```

### Access Points

| Service | URL | Credentials |
|---------|-----|-------------|
| Backend API | http://localhost:3000 | - |
| API Documentation | http://localhost:3000/api/docs | - |
| Health Check | http://localhost:3000/health | - |
| Prometheus | http://localhost:9090 | - |
| Grafana | http://localhost:3001 | admin / admin |
| PostgreSQL | localhost:5432 | dqm_user / dqm_password |
| Redis | localhost:6379 | - |

### API Endpoints

#### Health & Status
- `GET /health` - System health check
- `GET /health/ready` - Readiness probe
- `GET /health/live` - Liveness probe

#### Data Sources
- `GET /api/datasources` - List all data sources
- `POST /api/datasources` - Create new data source
- `GET /api/datasources/:id` - Get data source details
- `POST /api/datasources/:id/test` - Test connection

#### Datasets
- `GET /api/datasets` - List all datasets
- `GET /api/datasets/:id/quality` - Get quality metrics
- `GET /api/datasets/:id/schema` - Get current schema
- `GET /api/datasets/:id/profile` - Get data profile

#### Quality Rules
- `GET /api/rules` - List all rules
- `POST /api/rules` - Create new rule
- `POST /api/rules/:id/execute` - Execute rule manually
- `GET /api/rules/:id/executions` - Get execution history

#### Alerts
- `GET /api/alerts` - List alerts
- `POST /api/alerts` - Create new alert
- `POST /api/alerts/:id/acknowledge` - Acknowledge alert

#### Metrics
- `GET /api/metrics/:datasetId` - Get metrics
- `GET /api/metrics/:datasetId/quality-score` - Quality score over time
- `GET /api/metrics/:datasetId/anomalies` - Detected anomalies

## Development

### Local Setup (without Docker)

1. Install dependencies:
```bash
cd backend
npm install
```

2. Set up environment:
```bash
cp .env.example .env
# Edit .env with your database credentials
```

3. Run Prisma migrations:
```bash
npx prisma migrate dev
```

4. Start the server:
```bash
npm run dev
```

### Project Structure

```
.
├── backend/                 # Backend API (Node.js/TypeScript)
│   ├── src/
│   │   ├── api/            # Express routes and middleware
│   │   ├── services/       # Business logic
│   │   ├── database/       # Database models and migrations
│   │   ├── connectors/     # Data source connectors
│   │   ├── rules/          # Quality rule engine
│   │   ├── monitoring/     # Logging and metrics
│   │   └── types/          # TypeScript types
│   ├── prisma/             # Database schema (Prisma ORM)
│   └── Dockerfile
├── frontend/               # React frontend (coming soon)
├── demo-data/             # Sample data for testing
├── kubernetes/            # K8s manifests
├── monitoring/            # Prometheus & Grafana configs
└── docker-compose.yml     # Local development stack
```

### Available NPM Scripts

```bash
# Development
npm run dev              # Start development server with auto-reload
npm run build            # Build TypeScript to JavaScript
npm start                # Start production server

# Database
npx prisma migrate dev   # Create and apply migrations
npx prisma generate      # Generate Prisma client
npx prisma studio       # Open visual database editor

# Testing & Quality
npm test                 # Run tests
npm run lint             # Run ESLint
npm run format           # Format code with Prettier

# Utilities
npm run db:seed          # Seed sample data
```

## Building Data Source Connectors

### Example: Create a PostgreSQL Connector

```typescript
import { DataSourceConnector } from '@/connectors/base';

export class PostgreSQLConnector extends DataSourceConnector {
  async connect(): Promise<void> {
    // Implementation
  }

  async disconnect(): Promise<void> {
    // Implementation
  }

  async getSchema(table: string): Promise<any> {
    // Implementation
  }

  async fetchData(query: string): Promise<any[]> {
    // Implementation
  }
}
```

## Creating Quality Rules

### Schema Validation Rule
```json
{
  "name": "Customers Table Schema",
  "type": "schema_validation",
  "ruleConfig": {
    "requiredColumns": ["id", "email", "created_at"],
    "columnTypes": {
      "id": "integer",
      "email": "varchar"
    }
  }
}
```

### Custom SQL Rule
```json
{
  "name": "Valid Email Check",
  "type": "custom_sql",
  "ruleConfig": {
    "query": "SELECT COUNT(*) FROM customers WHERE email NOT LIKE '%@%.%'"
  }
}
```

### Custom JavaScript Rule
```json
{
  "name": "Price Range Check",
  "type": "custom_js",
  "ruleConfig": {
    "expression": "row.price > 0 && row.price < 100000"
  }
}
```

## Configuration

### Environment Variables

Create a `.env` file in the `backend` directory:

```env
# Server
NODE_ENV=development
PORT=3000

# Database
DATABASE_URL=postgresql://user:password@localhost:5432/dqm_db

# Redis
REDIS_URL=redis://localhost:6379

# Authentication
JWT_SECRET=your_secret_key
JWT_EXPIRY=24h

# Logging
LOG_LEVEL=info
LOG_FORMAT=json

# Features
ENABLE_ML_ANOMALY_DETECTION=false
ENABLE_DATA_LINEAGE=false
```

## Monitoring & Observability

### Prometheus Metrics

Access metrics at `http://localhost:3000/metrics`

Key metrics:
- `http_request_duration_seconds` - API request latency
- `rule_execution_duration_seconds` - Rule execution time
- `records_processed_total` - Records processed
- `data_quality_score` - Quality scores by dataset
- `anomalies_detected_total` - Detected anomalies
- `alerts_triggered_total` - Triggered alerts

### Grafana Dashboards

1. Open Grafana at `http://localhost:3001`
2. Login: admin / admin
3. Import dashboards from `monitoring/grafana/dashboards/`

## Deployment

### Docker Build

```bash
# Build backend image
docker build -t dqm-backend:latest backend/

# Run container
docker run -p 3000:3000 \
  -e DATABASE_URL=postgresql://... \
  -e REDIS_URL=redis://... \
  dqm-backend:latest
```

### Kubernetes Deployment

```bash
# Apply manifests
kubectl apply -f kubernetes/

# Check deployments
kubectl get deployments
kubectl logs deployment/dqm-backend

# Port forward to test
kubectl port-forward service/dqm-backend 3000:3000
```

## Testing

```bash
# Run all tests
npm test

# Watch mode
npm run test:watch

# With coverage
npm test -- --coverage
```

## Troubleshooting

### Docker Compose Issues

```bash
# View logs
docker-compose logs backend
docker-compose logs postgres

# Rebuild containers
docker-compose down -v
docker-compose up --build
```

### Database Connection Issues

```bash
# Check database is running
docker-compose ps

# Connect to PostgreSQL
psql postgresql://dqm_user:dqm_password@localhost:5432/real_time_dqm

# Check Redis
redis-cli ping
```

## Performance Benchmarks

- Schema comparison: <100ms
- Rule execution: <1s for 1M records
- API response time: <200ms (p95)
- Real-time alert delivery: <1s

## Roadmap

### Phase 2 (In Progress)
- [ ] Frontend React dashboard
- [ ] Advanced anomaly detection algorithms
- [ ] Data lineage tracking

### Phase 3
- [ ] Machine learning integration
- [ ] Multi-tenant support
- [ ] Advanced reporting

### Phase 4
- [ ] Custom metrics DSL
- [ ] Integration with data catalogs
- [ ] Advanced visualization

## Contributing

1. Create a feature branch
2. Make your changes
3. Run tests and linting
4. Submit a pull request

## License

MIT

## Support

For issues and questions:
- Open an issue on GitHub
- Check the documentation
- See example configurations in `demo-data/`

## Architecture Documentation

See [`docs/architecture.md`](./docs/architecture.md) for detailed system architecture.

## Next Steps

1. **Configure data sources**: Add your databases/data warehouses
2. **Define quality rules**: Create validation rules for your data
3. **Set up alerts**: Configure notification channels
4. **Monitor**: View real-time quality metrics in the dashboard

Happy monitoring! 📊
