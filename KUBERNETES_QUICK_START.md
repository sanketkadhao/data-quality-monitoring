# Kubernetes Deployment - Quick Reference

## Is Kubernetes FREE?

**YES! 100% FREE!**

- **Kubernetes (K8s)** itself: Open-source, FREE
- **Local deployment**: Minikube or Docker Desktop - FREE
- **Cloud deployment**:
  - **GKE (Google Cloud)**: 1 free cluster + 1 month free trial = FREE to start
  - **EKS (AWS)**: $0.10/hour per cluster + free tier = ~$73/month minimum
  - **AKS (Azure)**: Free to run, pay only for compute = ~$30-50/month
  - **Digital Ocean**: $5-12/month (cheapest)
  - **Linode**: $5-40/month
  - **Wayfinder**: Community edition FREE

## 3-Step Quick Start

### Step 1: Install Tools
```bash
# Kubernetes CLI (kubectl)
curl -LO "https://dl.k8s.io/release/$(curl -L -s https://dl.k8s.io/release/stable.txt)/bin/linux/amd64/kubectl"
chmod +x kubectl && sudo mv kubectl /usr/local/bin/

# Helm (package manager)
curl https://raw.githubusercontent.com/helm/helm/main/scripts/get-helm-3 | bash

# Minikube (local cluster) - OPTIONAL
curl -minikube-latest.linux-amd64 https://github.com/kubernetes/minikube/releases/download/latest/minikube-latest.linux-amd64
```

### Step 2: Deploy
```bash
# Option A: Local (Minikube)
minikube start --cpus 4 --memory 8192
bash scripts/deploy-k8s.sh  # Choose option 1

# Option B: Raw manifests
bash scripts/deploy-k8s.sh  # Choose option 2

# Option C: Helm (recommended)
bash scripts/deploy-k8s.sh  # Choose option 3
```

### Step 3: Access
```bash
# Check status
kubectl get pods -n dqm

# Port forward
kubectl port-forward -n dqm svc/dqm-backend 3000:3000
# Then: http://localhost:3000/health
```

## Files Generated

- ✅ **kubernetes/namespace-config.yaml** - Namespace & secrets
- ✅ **kubernetes/backend-deployment.yaml** - Backend with autoscaling
- ✅ **kubernetes/postgres-statefulset.yaml** - Database with storage
- ✅ **kubernetes/redis-deployment.yaml** - Cache layer
- ✅ **kubernetes/frontend-deployment.yaml** - React frontend
- ✅ **kubernetes/ingress.yaml** - HTTP ingress
- ✅ **helm/dqm/Chart.yaml** - Helm chart metadata
- ✅ **helm/dqm/values.yaml** - Helm configuration
- ✅ **docs/kubernetes-deployment.md** - Full guide
- ✅ **scripts/deploy-k8s.sh** - Automated deployment

## What's Configured

| Component | Config | Status |
|-----------|--------|--------|
| User Workload | 3 replicas (auto-scaled 3-10) | ✅ |
| Frontend | 2 replicas (auto-scaled 2-5) | ✅ |
| Database | StatefulSet with 10GB storage | ✅ |
| Cache | Single Redis instance | ✅ |
| Ingress | HTTPS ready | ✅ |
| Secrets | All credentials secured | ✅ |
| Health Checks | Liveness & readiness probes | ✅ |
| Resource Limits | Memory & CPU limits set | ✅ |
| Auto-scaling | HPA configured | ✅ |
| Monitoring | Prometheus integration | ✅ |

## Kubernetes vs Docker Compose

| Feature | Docker Compose | Kubernetes |
|---------|---|---|
| **Use Case** | Dev/Local | Production/Cloud |
| **Scaling** | Manual | Automatic |
| **Self-Healing** | No | Yes |
| **Rolling Updates** | Manual | Automatic |
| **Load Balancing** | Basic | Advanced |
| **Storage** | Simple | Persistent |
| **Cost** | Free | Free (cloud optional) |

## Deployment Comparison

| Method | Cost | Ease | Scaling | Use Case |
|--------|------|------|---------|----------|
| **Docker Compose** | FREE | ⭐⭐⭐⭐⭐ | Manual | Development |
| **Minikube** | FREE | ⭐⭐⭐⭐ | Manual | Learning |
| **Raw K8s** | FREE | ⭐⭐⭐ | Complex | Testing |
| **Helm** | FREE | ⭐⭐⭐⭐⭐ | Automatic | Production |
| **GKE** | $0-73/mo | ⭐⭐⭐⭐ | Auto | Enterprise |
| **EKS** | $73+/mo | ⭐⭐⭐ | Auto | AWS Users |
| **AKS** | $30+/mo | ⭐⭐⭐ | Auto | Azure Users |

## Common Commands

```bash
# Deployment
kubectl apply -f file.yaml              # Deploy
helm install name ./chart               # Deploy with Helm
kubectl delete -f file.yaml             # Delete
helm uninstall name                     # Delete with Helm

# Status
kubectl get pods -n dqm                 # List pods
kubectl get svc -n dqm                  # List services
kubectl get hpa -n dqm                  # List autoscalers
kubectl get pvc -n dqm                  # List volumes

# Debug
kubectl logs pod-name -n dqm            # View logs
kubectl describe pod pod-name -n dqm    # Details
kubectl exec -it pod-name -n dqm bash   # Shell access

# Scale
kubectl scale deployment dqm-backend -n dqm --replicas=5
kubectl autoscale deployment dqm-backend --min=3 --max=10 -n dqm

# Monitor
kubectl top pods -n dqm                 # CPU/Memory usage
watch kubectl get pods -n dqm           # Watch in real-time
```

## Troubleshooting

```bash
# Pod won't start?
kubectl describe pod <pod-name> -n dqm

# Can't connect?
kubectl port-forward -n dqm svc/dqm-backend 3000:3000

# Database issues?
kubectl exec -it dqm-postgres-0 -- psql -U dqm_user -d real_time_dqm

# Check disk space?
kubectl get pvc -n dqm
kubectl describe pvc dqm-postgres-pvc -n dqm
```

## Production Checklist

- ✅ Change all default passwords
- ✅ Enable RBAC (Role-Based Access Control)
- ✅ Setup TLS/HTTPS certificates
- ✅ Configure resource quotas
- ✅ Setup pod security policies
- ✅ Enable network policies
- ✅ Setup log aggregation
- ✅ Configure monitoring & alerting
- ✅ Backup database regularly
- ✅ Test disaster recovery

## Support

All manifests and Helm charts are provided. Choose based on your needs:
- **Learning**: Use raw manifests
- **Production**: Use Helm charts
- **Local Dev**: Use Docker Compose

Ready to deploy! 🚀
