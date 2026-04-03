# Setup and Installation Guide

## Table of Contents
1. [Prerequisites](#prerequisites)
2. [Quick Start with Docker](#quick-start-with-docker)
3. [Local Development Setup](#local-development-setup)
4. [Configuration](#configuration)
5. [First Steps](#first-steps)
6. [Troubleshooting](#troubleshooting)

## Prerequisites

### Windows
- **Docker Desktop**: [Download and install](https://www.docker.com/products/docker-desktop)
- **Node.js 20 LTS**: [Download from nodejs.org](https://nodejs.org/)
- **Git**: [Download and install](https://git-scm.com/)

### macOS
```bash
# Using Homebrew
brew install docker nodejs git

# Or install Docker Desktop from https://www.docker.com/products/docker-desktop
```

### Linux
```bash
# Ubuntu/Debian
sudo apt-get update
sudo apt-get install -y docker.io nodejs npm git

# Start Docker daemon
sudo systemctl start docker
sudo usermod -aG docker $USER  # Add user to docker group
```

## Quick Start with Docker

### 1. Navigate to Project Directory
```bash
cd "Real-Time Data Quality Monitoring"
```

### 2. Start Services
```bash
# Start all containers in the background
docker-compose up -d

# Or in foreground (to see logs)
docker-compose up
```

### 3. Verify All Services Are Running
```bash
# Check container status
docker-compose ps

# Check backend health
curl http://localhost:3000/health

# Expected response:
#{
#  "success": true,
#  "data": {
#    "status": "healthy",
#    "timestamp": "...",
#    "uptime": 12.5,
#    "checks": {...}
#  }
#}
```

### 4. Access Services

| Service | URL | Type |
|---------|-----|------|
| Backend API | http://localhost:3000 | API |
| Health Check | http://localhost:3000/health | Endpoint |
| Metrics | http://localhost:3000/metrics | Prometheus |
| Prometheus | http://localhost:9090 | Web UI |
| Grafana | http://localhost:3001 | Web UI |
| PostgreSQL | localhost:5432 | Database |
| MongoDB | localhost:27017 | Database |
| Demo PostgreSQL | localhost:5433 | Demo |
| Demo MongoDB | localhost:27017 | Demo |

### 5. Test API Endpoints
```bash
# List data sources
curl http://localhost:3000/api/datasources

# List datasets
curl http://localhost:3000/api/datasets

# List rules
curl http://localhost:3000/api/rules

# Get Prometheus metrics
curl http://localhost:3000/metrics | head -20
```

### 6. Stop Services
```bash
# Stop all containers
docker-compose down

# Stop and remove volumes (clean state)
docker-compose down -v
```

## Local Development Setup

### 1. Install Dependencies

```bash
# Backend setup
cd backend
npm install

# Frontend setup (when ready)
cd ../frontend
npm install
```

### 2. Environment Configuration

```bash
# Copy template
cp backend/.env.example backend/.env

# Edit with your values
cat backend/.env

# Required variables:
# DATABASE_URL=postgresql://dqm_user:dqm_password@localhost:5432/real_time_dqm
# REDIS_URL=redis://localhost:6379
# JWT_SECRET=your_secret_key_here
```

### 3. Start Services Locally

**Terminal 1 - Database & Cache:**
```bash
# Using Docker just for dependencies
docker-compose up postgres redis postgres-demo mongodb-demo prometheus grafana

# Keep this running
```

**Terminal 2 - Backend:**
```bash
cd backend

# Install dependencies (if not done)
npm install

# Run migrations (if database is fresh)
npx prisma migrate dev

# Start development server
npm run dev

# Server will be available at http://localhost:3000
```

**Terminal 3 - Frontend (when ready):**
```bash
cd frontend
npm install
npm run dev
```

### 4. Test Local Setup
```bash
# Check API
curl http://localhost:3000/health

# Check database connection (through API)
curl http://localhost:3000/api/datasources

# View logs
tail -f backend/logs/combined.log
```

## Configuration

### Backend Environment Variables

Create `backend/.env`:

```env
# Server Configuration
NODE_ENV=development
PORT=3000
HOST=localhost

# Database Configuration
DATABASE_URL=postgresql://dqm_user:dqm_password@localhost:5432/real_time_dqm
DATABASE_POOL_SIZE=20
DATABASE_TIMEOUT=30000

# Redis Configuration
REDIS_URL=redis://localhost:6379
REDIS_TTL=3600

# Authentication
JWT_SECRET=change_this_to_a_secure_random_string
JWT_EXPIRY=24h

# Logging
LOG_LEVEL=debug
LOG_FORMAT=json

# Alerting Configuration
SLACK_WEBHOOK_URL=https://hooks.slack.com/services/YOUR/WEBHOOK/URL
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASSWORD=your_app_password

# Demo Data Source Credentials
POSTGRES_DEMO_HOST=postgres-demo
POSTGRES_DEMO_PORT=5432
POSTGRES_DEMO_USER=demo_user
POSTGRES_DEMO_PASSWORD=demo_password
POSTGRES_DEMO_DATABASE=demo_db

MONGO_DEMO_URI=mongodb://mongo-demo:27017/demo_db

# Features
ENABLE_ML_ANOMALY_DETECTION=false
ENABLE_DATA_LINEAGE=false
ENABLE_MULTI_TENANT=false
```

### Docker Compose Customization

To use different images or configurations, edit `docker-compose.yml`:

```yaml
services:
  postgres:
    image: timescale/timescaledb:latest-pg15
    # Customize image, ports, volumes, environment variables
```

## First Steps

### 1. Create a Data Source

```bash
# Create a PostgreSQL data source (demo)
curl -X POST http://localhost:3000/api/datasources \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Demo PostgreSQL",
    "type": "postgres",
    "credentials": {
      "host": "postgres-demo",
      "port": 5432,
      "username": "demo_user",
      "password": "demo_password",
      "database": "demo_db"
    }
  }'
```

### 2. Test Connection

```bash
# Replace {id} with the ID from the response above
curl -X POST http://localhost:3000/api/datasources/{id}/test
```

### 3. Create a Dataset

```bash
# Add the customers table from demo PostgreSQL
curl -X POST http://localhost:3000/api/datasets \
  -H "Content-Type: application/json" \
  -d '{
    "name": "customers",
    "dataSourceId": "{datasource_id}",
    "description": "Customer master data"
  }'
```

### 4. Create a Quality Rule

```bash
# Create a schema validation rule
curl -X POST http://localhost:3000/api/rules \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Customers Schema Check",
    "datasetId": "{dataset_id}",
    "type": "schema_validation",
    "ruleConfig": {
      "requiredColumns": ["id", "email", "created_at"],
      "columnTypes": {
        "id": "integer",
        "email": "varchar"
      }
    },
    "severity": "error"
  }'
```

### 5. Execute Rule

```bash
# Manually execute the rule
curl -X POST http://localhost:3000/api/rules/{rule_id}/execute
```

### 6. Check Metrics

```bash
# Get quality metrics for the dataset
curl http://localhost:3000/api/metrics/{dataset_id}/quality-score
```

### 7. Monitor in Grafana

1. Open http://localhost:3001
2. Login with **admin / admin**
3. Go to Dashboards > Browse
4. Create a new dashboard or import existing ones

## Database Migrations

### Create a New Migration

```bash
cd backend

# Create migration file
npx prisma migrate dev --name add_new_table

# The CLI will:
# 1. Create migration file in prisma/migrations
# 2. Apply it to your database
# 3. Regenerate Prisma Client
```

### View Database Schema

```bash
# Open Prisma Studio (visual database editor)
npx prisma studio

# Opens interactive database browser at http://localhost:5555
```

### Reset Database

```bash
# WARNING: This will delete all data!
npx prisma migrate reset

# Confirm when prompted
```

## Development Workflow

### Making Code Changes

1. **Edit files** in `backend/src/`
2. **Auto-reload** happens with `npm run dev`
3. **Check logs** for errors: `tail -f backend/logs/combined.log`

### Creating a New Service

```typescript
// backend/src/services/myService.ts
import logger from '@/monitoring/logger';

export class MyService {
  async doSomething() {
    logger.info('Doing something');
  }
}
```

### Creating a New API Route

```typescript
// backend/src/api/routes/myRoute.ts
import { Router } from 'express';
import { asyncHandler } from '@/api/middleware';

const router = Router();

router.get('/', asyncHandler(async (req, res) => {
  res.json({ success: true, message: 'Hello' });
}));

export default router;
```

### Adding to Main App

```typescript
// backend/src/api/app.ts
import myRoutes from '@/api/routes/myRoute';

// Add to app
app.use('/api/my', authMiddleware, myRoutes);
```

## Running Tests

```bash
cd backend

# Run all tests
npm test

# Watch mode (re-run on file changes)
npm run test:watch

# Coverage report
npm test -- --coverage
```

## Building for Production

### Build Docker Image

```bash
# Build backend image
docker build -t dqm-backend:1.0.0 backend/

# Run container
docker run -p 3000:3000 \
  -e NODE_ENV=production \
  -e DATABASE_URL=postgresql://... \
  -e JWT_SECRET=... \
  dqm-backend:1.0.0
```

### Build Frontend

```bash
cd frontend
npm run build

# Output in dist/
```

##  Troubleshooting

### Docker Issues

**Container won't start:**
```bash
# Check logs
docker-compose logs backend

# Rebuild
docker-compose down -v
docker-compose up --build
```

**Port already in use:**
```bash
# Change port in docker-compose.yml or .env
# Or kill existing process:
lsof -i :3000  # Find process
kill -9 <PID>  # Kill process
```

### Database Connection Issues

**Cannot connect to PostgreSQL:**
```bash
# Check if running
docker-compose ps postgres

# Check logs
docker-compose logs postgres

# Test connection
psql postgresql://dqm_user:dqm_password@localhost:5432/real_time_dqm

# Or from Docker
docker-compose exec postgres psql -U dqm_user -d real_time_dqm
```

**Migrations failed:**
```bash
# Check migration status
npx prisma migrate status

# Reset and retry
npx prisma migrate reset
npx prisma migrate dev
```

### API Issues

**Empty responses:**
- Check environment variables in `.env`
- Verify database connection: `curl http://localhost:3000/health`
- Check logs: `tail -f backend/logs/error.log`

**Slow queries:**
- Check database indexes
- Monitor with Prometheus: http://localhost:9090
- View Grafana dashboards: http://localhost:3001

### Memory Issues

**Out of memory with large datasets:**
- Increase Node.js memory: `node --max-old-space-size=4096 dist/index.js`
- Use pagination in API queries
- Implement data chunking in connectors

## Next Steps

1. **Configure your data sources**: Add connections to your databases
2. **Create quality rules**: Define validation rules for your data
3. **Set up alerts**: Configure notification channels (Slack, Email)
4. **Build dashboard**: Create monitoring dashboards
5. **Deploy**: Set up production Kubernetes deployment

## Getting Help

- **Check logs**: `backend/logs/combined.log`
- **API Documentation**: [API Docs](./docs/api.md)
- **Architecture**: [Architecture Overview](./docs/architecture.md)
- **Example Configurations**: Check `demo-data/` folder

## Support

For issues:
1. Check the logs: `docker-compose logs`
2. Try clean start: `docker-compose down -v && docker-compose up`
3. Review the README and documentation
4. Check [GitHub Issues](https://github.com/yourrepo/issues)
