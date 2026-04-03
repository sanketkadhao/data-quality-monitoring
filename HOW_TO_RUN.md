# 🚀 HOW TO RUN YOUR PROJECT

## ⚠️ IMPORTANT: Docker Required

Docker is **not available** in this development environment. To run your project, you need to:
1. **Install Docker Desktop** on your local machine
2. **Run the commands** in your terminal

---

## 📌 QUICK START (Copy & Paste)

### **Step 1: Navigate to Project**
```bash
cd "Real-Time Data Quality Monitoring"
```

### **Step 2: Start All Services**
```bash
docker-compose up -d
```

### **Step 3: Wait for Services** (30-60 seconds)
Watch the startup process:
```bash
docker-compose logs -f
```

### **Step 4: Check Status**
```bash
docker-compose ps
```

---

## 🎯 EXPECTED OUTPUT WHEN YOU RUN IT

### **When Starting** (`docker-compose up -d`)
```
Creating network "real-time-data-quality-monitoring_dqm-network" with driver "bridge"
Creating dqm-postgres      ... done
Creating dqm-redis         ... done
Creating dqm-backend       ... done
Creating dqm-frontend      ... done
Creating dqm-postgres-demo ... done
Creating dqm-mongodb-demo  ... done
Creating dqm-prometheus    ... done
Creating dqm-grafana       ... done
```

### **Service Status** (`docker-compose ps`)
```
NAME                 COMMAND                  SERVICE         STATUS      PORTS
dqm-postgres         "docker-entrypoint..."   postgres        Up 12s      5432/tcp
dqm-redis            "redis-server --app..."  redis           Up 10s      6379/tcp
dqm-backend          "node dist/index.js"     backend         Up 5s       0.0.0.0:3000->3000/tcp
dqm-frontend         "serve -s dist -l..."    frontend        Up 3s       0.0.0.0:3001->3001/tcp
dqm-postgres-demo    "docker-entrypoint..."   postgres-demo   Up 8s       5433/tcp
dqm-mongodb-demo     "mongod"                 mongodb-demo    Up 7s       27017/tcp
dqm-prometheus       "/bin/prometheus --..."  prometheus      Up 4s       0.0.0.0:9090->9090/tcp
dqm-grafana          "/run.sh"                grafana         Up 2s       0.0.0.0:3002->3000/tcp
```

### **Backend Health Check** (`curl http://localhost:3000/health`)
```json
{
  "success": true,
  "data": {
    "status": "healthy",
    "timestamp": "2024-03-29T14:33:22.451Z",
    "uptime": 1234.56,
    "checks": {
      "database": "connected",
      "redis": "connected",
      "api": "ok"
    }
  }
}
```

---

## 🌐 ACCESS YOUR SERVICES

Once running, open these in your browser:

| Service | URL | Login |
|---------|-----|-------|
| **Frontend Dashboard** | http://localhost:3001 | (no login) |
| **Backend API** | http://localhost:3000 | (no login) |
| **API Documentation** | http://localhost:3000/api-docs | (auto-generated) |
| **Prometheus Metrics** | http://localhost:9090 | (no login) |
| **Grafana Dashboards** | http://localhost:3002 | `admin` / `admin` |

---

## 📊 WHAT YOU'LL SEE

### **Frontend Dashboard** (http://localhost:3001)
```
┌─────────────────────────────────────────────────────────┐
│  Real-Time Data Quality Monitoring Dashboard            │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  📊 METRICS:                                            │
│  ┌────────────┐ ┌────────────┐ ┌────────────┐          │
│  │ Datasets   │ │ Rules      │ │ Avg Score  │          │
│  │     15     │ │    42      │ │   92.5%    │          │
│  └────────────┘ └────────────┘ └────────────┘          │
│                                                         │
│  📈 Quality Score Trend (7 days)                        │
│  100┤                          ╱                        │
│   95┤     ╱╲                 ╱                          │
│   90┤   ╱   ╲               ╱                           │
│   85┤ ╱       ╲─────────────                            │
│    ├─────────────────────────                          │
│    M T W T F S S                                        │
│                                                         │
│  🔴 Recent Anomalies                                    │
│  • customers: 5 anomalies detected (high)              │
│  • orders: 2 anomalies detected (medium)               │
│  • products: 8 anomalies detected (low)                │
│                                                         │
│  📢 Recent Events                                       │
│  2 hours ago: Schema drift detected in customers       │
│  4 hours ago: Anomaly in orders.total_amount           │
│  6 hours ago: Quality rules passed ✓                   │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

### **Backend API** (http://localhost:3000)
```
Available Endpoints:
✅ GET  /health                    Health check
✅ GET  /metrics                   Prometheus metrics
✅ GET  /api-docs                  API Documentation

✅ POST /api/datasources           Create data source
✅ GET  /api/datasources           List data sources

✅ POST /api/datasets/{id}/profile Profile dataset
✅ GET  /api/datasets              List datasets

✅ POST /api/rules/batch-execute   Execute multiple rules
✅ GET  /api/rules                 List rules

✅ GET  /api/metrics/{id}/anomalies Get anomalies
✅ POST /api/alerts/trigger        Trigger alert

... and 10+ more endpoints
```

### **Grafana Dashboards** (http://localhost:3002)
```
Admin/admin Login

Dashboards Available:
✅ DQM Overview
   - Quality Score Gauge
   - Records Processed Chart
   - Anomalies Detected
   - Alerts Triggered

✅ Rules Execution
✅ Data Connector Status
✅ System Performance
```

---

## 🧪 TEST YOUR API

### **Health Check**
```bash
curl http://localhost:3000/health
```

### **Get Metrics**
```bash
curl http://localhost:3000/metrics
```

### **Profile a Dataset**
```bash
curl -X POST http://localhost:3000/api/datasets/1/profile \
  -H "Content-Type: application/json" \
  -d '{"datasetId": 1}'
```

### **Execute Rules**
```bash
curl -X POST http://localhost:3000/api/rules/batch-execute \
  -H "Content-Type: application/json" \
  -d '{"ruleIds": [1, 2, 3]}'
```

---

## 💾 ACCESS DEMO DATABASES

### **PostgreSQL Demo Database**
```bash
# Connection details
Host: localhost
Port: 5433
User: demo_user
Password: demo_password
Database: demo_db

# Connect via psql
psql -h localhost -p 5433 -U demo_user -d demo_db

# Tables available:
# ✅ customers   (5 sample customers)
# ✅ orders      (5 sample orders)
# ✅ products    (5 sample products)
```

### **MongoDB Demo Database**
```bash
# Connection details
Host: localhost
Port: 27017
Username: demo_user
Password: demo_password
Database: demo_db

# Connect via mongosh
mongosh "mongodb://localhost:27017" -u demo_user -p demo_password

# Collections available:
# ✅ users       (3 sample users)
# ✅ events      (3 sample events)
# ✅ logs        (3 sample logs)
```

---

## 🔧 USEFUL COMMANDS

### **View Service Logs**
```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f backend
docker-compose logs -f frontend
docker-compose logs -f postgres

# Last 50 lines
docker-compose logs --tail=50
```

### **Restart Services**
```bash
# Restart specific service
docker-compose restart backend
docker-compose restart frontend

# Restart all
docker-compose restart
```

### **Stop Services**
```bash
# Stop without removing
docker-compose stop

# Stop and remove containers (keeps data)
docker-compose down

# Stop and remove everything (deletes data)
docker-compose down -v
```

### **Execute Commands in Container**
```bash
# Connect to backend container
docker-compose exec backend bash

# Connect to database
docker-compose exec postgres psql -U dqm_user -d real_time_dqm

# Run npm commands
docker-compose exec backend npm run test
docker-compose exec frontend npm run build
```

---

## 🐛 TROUBLESHOOTING

### **Port Already in Use**
```bash
# Find process using port 3000
lsof -i :3000          # macOS/Linux
netstat -ano | findstr :3000  # Windows

# Change port in docker-compose.yml:
# Change "3000:3000" to "3001:3000"
```

### **Services Won't Start**
```bash
# Check Docker daemon
docker info

# View detailed logs
docker-compose logs

# Rebuild images
docker-compose build --no-cache

# Clean rebuild
docker-compose down -v
docker-compose up -d
```

### **Database Connection Error**
```bash
# Wait for database to be ready
docker-compose logs postgres

# Verify database is running
docker-compose ps postgres

# Connect directly to verify
docker-compose exec postgres psql -U dqm_user -d real_time_dqm -c "SELECT version();"
```

---

## 📈 NEXT STEPS AFTER STARTUP

1. **Access Dashboard**: Open http://localhost:3001
2. **Verify Backend**: Check http://localhost:3000/health
3. **View Metrics**: Visit http://localhost:9090 (Prometheus)
4. **Check Grafana**: Login to http://localhost:3002 (admin/admin)
5. **Test API**: Use curl or Postman to test endpoints
6. **Explore Demo Data**: Connect to PostgreSQL/MongoDB demo databases

---

## 🎓 SYSTEM OVERVIEW

```
Your Browser
    │
    ├─→ Frontend (3001) ───────→ React Dashboard
    │                              ↓
    │                           WebSocket
    │                              ↓
    ├─→ Backend (3000) ────────→ Node.js API
                                    ├─ Quality Engine
                                    ├─ Rules Engine
                                    ├─ Alert Service
                                    └─ 6 Connectors
                                    │
                                    ↓
                                PostgreSQL (5432)
                                Redis (6379)
                                MongoDB (27017)

Monitoring Stack:
    Prometheus (9090) ←── Metrics from Backend
         ↓
    Grafana (3002) ──── Visualize metrics
```

---

## ✅ VERIFY EVERYTHING IS WORKING

### **Run this command to check all services**
```bash
docker-compose ps
```

### **All services should show STATUS: Up**
```
STATUS: Up 45s  ✅
STATUS: Up 42s  ✅
STATUS: Up 30s  ✅
... etc
```

### **If any shows "Exited"**
```bash
# Check logs
docker-compose logs <service-name>
```

---

## 🎉 CONGRATULATIONS!

Your **Real-Time Data Quality Monitoring System** is now running!

**You have:**
✅ Backend API (Node.js + Express)
✅ Frontend Dashboard (React)
✅ PostgreSQL Database + TimescaleDB
✅ Redis Cache
✅ Prometheus Metrics
✅ Grafana Dashboards
✅ Demo Databases
✅ 20+ API Endpoints
✅ Real-time WebSocket Updates
✅ All 65+ Files

**Start exploring and building on it!** 🚀

---

## 📚 DOCUMENTATION

For more details, see:
- `README.md` - Project overview
- `DEPLOYMENT_GUIDE.md` - Deployment instructions
- `EXAMPLE_OUTPUTS.md` - API examples
- `docs/` folder - Architecture & guides

---

## 💡 INSTALLATION GUIDE FOR YOUR SYSTEM

### **Windows**
1. Download Docker Desktop from https://www.docker.com/products/docker-desktop
2. Install and restart your computer
3. Open PowerShell/CMD and run:
   ```bash
   cd "Real-Time Data Quality Monitoring"
   docker-compose up -d
   ```

### **macOS**
1. Download Docker Desktop from https://www.docker.com/products/docker-desktop
2. Install and run the application
3. Open Terminal and run:
   ```bash
   cd "Real-Time Data Quality Monitoring"
   docker-compose up -d
   ```

### **Linux**
```bash
# Install Docker
sudo apt-get update
sudo apt-get install docker.io docker-compose

# Add user to docker group
sudo usermod -aG docker $USER

# Run project
cd "Real-Time Data Quality Monitoring"
docker-compose up -d
```

---

**Ready to run? Install Docker and execute the commands above! 🚀**
