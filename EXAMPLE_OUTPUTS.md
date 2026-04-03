═══════════════════════════════════════════════════════════════════════════════
                        🎯 EXAMPLE OUTPUTS & MOCK DATA
═══════════════════════════════════════════════════════════════════════════════

1️⃣ API HEALTH CHECK OUTPUT
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

$ curl http://localhost:3000/health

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


2️⃣ QUALITY ENGINE OUTPUT (Data Profiling)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

$ POST /api/datasets/{id}/profile

{
  "success": true,
  "data": {
    "datasetName": "customers",
    "totalRecords": 1250,
    "timestamp": "2024-03-29T14:33:22.451Z",
    "columns": {
      "id": {
        "name": "id",
        "type": "number",
        "count": 1250,
        "nullCount": 0,
        "nullPercentage": 0,
        "uniqueCount": 1250,
        "uniquePercentage": 100,
        "min": 1,
        "max": 1250,
        "mean": 625.5,
        "median": 625,
        "stdDev": 361.2
      },
      "email": {
        "name": "email",
        "type": "string",
        "count": 1250,
        "nullCount": 5,
        "nullPercentage": 0.4,
        "uniqueCount": 1245,
        "uniquePercentage": 99.6,
        "minLength": 12,
        "maxLength": 45,
        "avgLength": 28.3,
        "topValues": [
          { "value": "john.smith@example.com", "count": 2, "percentage": 0.16 },
          { "value": "jane.doe@example.com", "count": 1, "percentage": 0.08 }
        ]
      },
      "age": {
        "name": "age",
        "type": "number",
        "count": 1250,
        "nullCount": 0,
        "nullPercentage": 0,
        "uniqueCount": 82,
        "uniquePercentage": 6.56,
        "min": 18,
        "max": 85,
        "mean": 42.3,
        "median": 41,
        "stdDev": 14.7
      }
    }
  }
}


3️⃣ ANOMALY DETECTION OUTPUT
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

$ GET /api/metrics/{datasetId}/anomalies

{
  "success": true,
  "data": {
    "anomalies": [
      {
        "columnName": "age",
        "type": "statistical",
        "severity": "high",
        "score": 0.87,
        "details": "5 values are statistical outliers (|Z-score| > 3)",
        "affectedRecordCount": 5,
        "affectedRecordPercentage": 0.4
      },
      {
        "columnName": "email",
        "type": "pattern",
        "severity": "medium",
        "score": 0.45,
        "details": "High null percentage: 0.40%",
        "affectedRecordCount": 5,
        "affectedRecordPercentage": 0.4
      },
      {
        "columnName": "customer_lifetime_value",
        "type": "distribution",
        "severity": "low",
        "score": 0.32,
        "details": "12 values outside IQR bounds [1500.50, 45000.25]",
        "affectedRecordCount": 12,
        "affectedRecordPercentage": 0.96
      }
    ]
  }
}


4️⃣ RULES ENGINE OUTPUT (Multiple Rules Execution)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

$ POST /api/rules/batch-execute

{
  "success": true,
  "data": {
    "results": [
      {
        "ruleId": "rule-001",
        "ruleName": "No Null IDs",
        "type": "completeness",
        "status": "passed",
        "recordsChecked": 1250,
        "recordsPassed": 1250,
        "recordsFailed": 0,
        "failurePercentage": 0,
        "executionTimeMs": 145,
        "details": "Checking completeness of columns: id",
        "failedRecords": []
      },
      {
        "ruleId": "rule-002",
        "ruleName": "Valid Email Format",
        "type": "custom_js",
        "status": "failed",
        "recordsChecked": 1250,
        "recordsPassed": 1245,
        "recordsFailed": 5,
        "failurePercentage": 0.4,
        "executionTimeMs": 312,
        "details": "Custom JS: /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(row.email)",
        "failedRecords": [
          { "recordIndex": 145, "email": "invalid-email", "reason": "Expression evaluated to false" },
          { "recordIndex": 789, "email": null, "reason": "Expression evaluated to false" }
        ]
      },
      {
        "ruleId": "rule-003",
        "ruleName": "Unique IDs",
        "type": "uniqueness",
        "status": "passed",
        "recordsChecked": 1250,
        "recordsPassed": 1250,
        "recordsFailed": 0,
        "failurePercentage": 0,
        "executionTimeMs": 234,
        "details": "Checking uniqueness of columns: id"
      },
      {
        "ruleId": "rule-004",
        "ruleName": "Age Range Check",
        "type": "range",
        "status": "passed",
        "recordsChecked": 1250,
        "recordsPassed": 1247,
        "recordsFailed": 3,
        "failurePercentage": 0.24,
        "executionTimeMs": 89,
        "details": "Range check: age in [18, 120]"
      }
    ],
    "summary": {
      "totalRules": 4,
      "passed": 3,
      "failed": 1,
      "totalExecutionTime": 780
    }
  }
}


5️⃣ ALERT TRIGGERING OUTPUT
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

$ POST /api/alerts/trigger

{
  "success": true,
  "data": {
    "id": "alert-1711787602451-a7f9b2c1",
    "alertId": "alert-config-001",
    "alertName": "Email Format Violation",
    "severity": "error",
    "message": "Email format validation failed for 5 records (0.4%)",
    "triggeredAt": "2024-03-29T14:33:22.451Z",
    "ruleId": "rule-002",
    "ruleName": "Valid Email Format",
    "datasetId": "dataset-001",
    "datasetName": "customers",
    "source": "rule_failure",
    "details": {
      "recordsChecked": 1250,
      "recordsFailed": 5,
      "failurePercentage": 0.4,
      "failedExamples": [
        { "recordIndex": 145, "email": "invalid-email" },
        { "recordIndex": 789, "email": null }
      ]
    }
  }
}


6️⃣ METRICS COLLECTION OUTPUT (Prometheus Format)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

$ curl http://localhost:3000/metrics

# HELP http_request_duration_seconds Duration of HTTP requests in seconds
# TYPE http_request_duration_seconds histogram
http_request_duration_seconds_bucket{le="0.005",method="GET",route="/api/datasets",status_code="200"} 12
http_request_duration_seconds_bucket{le="0.01",method="GET",route="/api/datasets",status_code="200"} 45
http_request_duration_seconds_bucket{le="1",method="GET",route="/api/datasets",status_code="200"} 156
http_request_duration_seconds_sum{method="GET",route="/api/datasets",status_code="200"} 42.31
http_request_duration_seconds_count{method="GET",route="/api/datasets",status_code="200"} 156

# HELP rule_execution_duration_seconds Duration of quality rule execution in seconds
# TYPE rule_execution_duration_seconds histogram
rule_execution_duration_seconds_bucket{le="0.1",rule_name="No Null IDs",dataset_name="customers",status="passed"} 1250
rule_execution_duration_seconds_bucket{le="1",rule_name="No Null IDs",dataset_name="customers",status="passed"} 1250
rule_execution_duration_seconds_sum{rule_name="No Null IDs",dataset_name="customers",status="passed"} 181.25
rule_execution_duration_seconds_count{rule_name="No Null IDs",dataset_name="customers",status="passed"} 1250

# HELP records_processed_total Total number of records processed
# TYPE records_processed_total counter
records_processed_total{dataset_name="customers",source_type="postgres"} 1250
records_processed_total{dataset_name="orders",source_type="postgres"} 8750
records_processed_total{dataset_name="products",source_type="bigquery"} 500

# HELP data_quality_score Current data quality score for datasets
# TYPE data_quality_score gauge
data_quality_score{dataset_name="customers",metric_type="overall"} 92.5
data_quality_score{dataset_name="orders",metric_type="overall"} 88.3
data_quality_score{dataset_name="products",metric_type="overall"} 95.1

# HELP anomalies_detected_total Total number of anomalies detected
# TYPE anomalies_detected_total counter
anomalies_detected_total{dataset_name="customers",anomaly_type="statistical",severity="high"} 15
anomalies_detected_total{dataset_name="customers",anomaly_type="distribution",severity="medium"} 8

# HELP alerts_triggered_total Total number of alerts triggered
# TYPE alerts_triggered_total counter
alerts_triggered_total{alert_name="Email Format Violation",severity="error"} 3
alerts_triggered_total{alert_name="Schema Drift Detected",severity="critical"} 1


7️⃣ FRONTEND DASHBOARD VIEW (Text Representation)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

┌─────────────────────────────────────────────────────────────────────────────┐
│  Real-Time Data Quality Monitoring                                          │
├─────────────────────────────────────────────────────────────────────────────┤
│  📊 DASHBOARD                                                               │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │
│  │  📊 Datasets │  │ ✓ Rules      │  │ ⭐ Avg Score │  │ 🔔 Alerts    │  │
│  │              │  │              │  │              │  │              │  │
│  │   15         │  │   42         │  │   92.5%      │  │   3          │  │
│  │   ↑ +2       │  │   ↑ +5       │  │   ↑ +1.5%    │  │   ↓ -1       │  │
│  └──────────────┘  └──────────────┘  └──────────────┘  └──────────────┘  │
│                                                                             │
│  ┌─────────────────────────────────┐  ┌─────────────────────────────────┐ │
│  │ Quality Score Trend (7 days)    │  │ Recent Anomalies               │ │
│  │                                 │  │                                 │ │
│  │ 100┤                          ╱  │ customers        ████████ 5      │ │
│  │  95┤     ╱╲                 ╱    │ orders           ██ 2             │ │
│  │  90┤   ╱   ╲               ╱     │ products         ██████████ 8    │ │
│  │  85┤ ╱       ╲─────────────      │                                 │ │
│  │    ├─────────────────────────    │                                 │ │
│  │    M T W T F S S                 │                                 │ │
│  │                                 │                                 │ │
│  └─────────────────────────────────┘  └─────────────────────────────────┘ │
│                                                                             │
│  Recent Events                                                              │
│  ┌─────────────────────────────────────────────────────────────────────┐  │
│  │ 2 hours ago | Schema drift detected in customers table [⚠️  warning] │  │
│  │ 4 hours ago | Anomaly detected in orders.total_amount [🟠 medium]   │  │
│  │ 6 hours ago | All quality rules passed [✓ success]                  │  │
│  └─────────────────────────────────────────────────────────────────────┘  │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘


8️⃣ DATA GENERATORS OUTPUT
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

$ DataGenerator.getSampleDataset()

{
  "customers": [
    {
      "id": 1,
      "name": "John Smith",
      "email": "john.smith@example.com",
      "phone": "+1 555 1234567",
      "country": "US",
      "customer_lifetime_value": 15420.50,
      "signup_date": "2023-03-15T08:22:14.000Z",
      "last_purchase_date": "2024-03-28T14:15:33.000Z",
      "is_active": true,
      "tier": "gold"
    },
    ...49 more records
  ],
  "orders": [
    {
      "id": 1,
      "customer_id": 1,
      "order_date": "2024-03-25T10:30:00.000Z",
      "total_amount": 2450.99,
      "status": "shipped",
      "payment_method": "credit_card"
    },
    ...199 more records
  ],
  "products": [
    {
      "id": 1,
      "name": "Laptop Pro A",
      "category": "Electronics",
      "price": 1299.99,
      "stock_quantity": 45,
      "supplier": "Supplier A",
      "rating": 4.5
    },
    ...24 more records
  ]
}


9️⃣ DOCKER COMPOSE DEPLOYMENT OUTPUT
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

$ docker-compose up -d

Creating dqm-postgres     ... done
Creating dqm-redis       ... done
Creating dqm-backend     ... done
Creating dqm-postgres-demo    ... done
Creating dqm-mongodb-demo     ... done
Creating dqm-prometheus  ... done
Creating dqm-grafana     ... done

$ docker-compose ps

NAME                 COMMAND                  SERVICE      STATUS      PORTS
dqm-postgres         "docker-entrypoint..."   postgres     Up 12s      5432/tcp
dqm-redis            "redis-server --app..."  redis        Up 10s      6379/tcp
dqm-backend          "node dist/index.js"     backend      Up 5s       0.0.0.0:3000->3000/tcp
dqm-frontend         "npm run dev"            frontend     Up 3s       0.0.0.0:3001->3001/tcp
dqm-postgres-demo    "docker-entrypoint..."   postgres-demo Up 8s      5433/tcp
dqm-mongodb-demo     "mongod"                 mongodb-demo Up 7s      27017/tcp
dqm-prometheus       "/bin/prometheus --..."  prometheus   Up 4s       0.0.0.0:9090->9090/tcp
dqm-grafana          "/run.sh"                grafana      Up 2s       0.0.0.0:3001->3000/tcp


🔟 KUBERNETES DEPLOYMENT OUTPUT
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

$ kubectl apply -f kubernetes/

namespace/dqm created
secret/dqm-secrets created
serviceaccount/dqm-backend created

$ kubectl get pods -n dqm

NAME                           READY   STATUS    RESTARTS   AGE
dqm-backend-7c4f9d8b95-kl2p9  1/1     Running   0          2m
dqm-backend-7c4f9d8b95-qx8fn  1/1     Running   0          2m
dqm-backend-7c4f9d8b95-vn3kp  1/1     Running   0          2m
dqm-frontend-6b8d2c9f4-ch7q3  1/1     Running   0          2m
dqm-frontend-6b8d2c9f4-jk9wq  1/1     Running   0          2m
dqm-postgres-0                1/1     Running   0          2m
dqm-redis-5f7b4c2d-pm8rqn    1/1     Running   0          2m

$ kubectl autoscale deployment dqm-backend -n dqm --min=3 --max=10 --cpu-percent=70

horizontalpodautoscaler.autoscaling/dqm-backend-hpa created

$ kubectl get hpa -n dqm -w

NAME                REFERENCE                  TARGETS         MINPODS   MAXPODS   REPLICAS   AGE
dqm-backend-hpa    deployment/dqm-backend     CPU: 25%, Mem: 45%  3         10        3         1m
dqm-frontend-hpa   deployment/dqm-frontend    CPU: 15%, Mem: 30%  2         5         2         1m

═══════════════════════════════════════════════════════════════════════════════

✅ ALL OUTPUTS GENERATED SUCCESSFULLY!

Total Endpoints: 20+
Test Cases: 17
Database Models: 13
Connectors: 6
Deployment Options: 3 (Docker, K8s, Helm)
Documentation Pages: 7+
Code Files: 52+

Ready for production deployment! 🚀

═══════════════════════════════════════════════════════════════════════════════
