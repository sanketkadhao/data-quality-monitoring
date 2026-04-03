# Kubernetes & Helm Deployment Guide

## Overview

This guide explains how to deploy the Real-Time Data Quality Monitoring System to Kubernetes using either:
1. **Raw Kubernetes Manifests** (for learning)
2. **Helm Charts** (recommended for production)

## Prerequisites

### Install Required Tools

```bash
# Kubernetes CLI
curl -LO "https://dl.k8s.io/release/$(curl -L -s https://dl.k8s.io/release/stable.txt)/bin/linux/amd64/kubectl"
chmod +x kubectl
sudo mv kubectl /usr/local/bin/

# Helm (Kubernetes package manager)
curl https://raw.githubusercontent.com/helm/helm/main/scripts/get-helm-3 | bash

# Verify installations
kubectl version --client
helm version
```

## Option 1: Local Development (Minikube)

### Setup Minikube

```bash
# Install Minikube
curl -minikube-latest.linux-amd64 https://github.com/kubernetes/minikube/releases/download/latest/minikube-latest.linux-amd64
chmod +x minikube-latest.linux-amd64
sudo mv minikube-latest.linux-amd64 /usr/local/bin/minikube

# Start local cluster
minikube start --cpus 4 --memory 8192 --vm-driver docker

# Verify
minikube status
kubectl cluster-info
```

### Deploy with Raw Manifests

```bash
# Create namespace and config
kubectl apply -f kubernetes/namespace-config.yaml

# Deploy PostgreSQL
kubectl apply -f kubernetes/postgres-statefulset.yaml

# Deploy Redis
kubectl apply -f kubernetes/redis-deployment.yaml

# Build and load Docker images
docker build -t dqm-backend:latest backend/
docker build -t dqm-frontend:latest frontend/

# Load into minikube
minikube image load dqm-backend:latest
minikube image load dqm-frontend:latest

# Deploy Backend
kubectl apply -f kubernetes/backend-deployment.yaml

# Deploy Frontend
kubectl apply -f kubernetes/frontend-deployment.yaml

# Deploy Ingress
kubectl apply -f kubernetes/ingress.yaml

# Wait for all pods to be running
kubectl get pods -n dqm -w
```

### Access Services (Minikube)

```bash
# Get Minikube IP
MINIKUBE_IP=$(minikube ip)

# Add to /etc/hosts
echo "$MINIKUBE_IP dqm.example.com" | sudo tee -a /etc/hosts

# Start tunnel (in separate terminal)
minikube tunnel

# Access services
curl http://dqm.example.com
curl http://dqm.example.com/api/health
curl http://dqm.example.com/metrics
```

## Option 2: Production Deployment (Helm)

### Install Helm Chart

```bash
# Create namespace
kubectl create namespace dqm

# Create secrets (change values!)
kubectl create secret generic dqm-secrets -n dqm \
  --from-literal=database-url='postgresql://dqm_user:dqm_password@dqm-postgres:5432/real_time_dqm' \
  --from-literal=redis-url='redis://:redis_password@dqm-redis:6379' \
  --from-literal=jwt-secret='your-secure-random-string' \
  --from-literal=redis-password='redis_password' \
  --from-literal=postgres-password='dqm_password'

# Update values.yaml with your domain
vim helm/dqm/values.yaml

# Install using Helm
helm install dqm ./helm/dqm -n dqm

# Or upgrade existing release
helm upgrade dqm ./helm/dqm -n dqm

# Verify installation
helm list -n dqm
kubectl get all -n dqm
```

### Monitor Deployment

```bash
# Check pod status
kubectl get pods -n dqm -w

# View logs
kubectl logs -n dqm deployment/dqm-backend -f
kubectl logs -n dqm deployment/dqm-frontend -f

# Check for errors
kubectl describe pod -n dqm $(kubectl get pods -n dqm | grep backend | awk '{print $1}')
```

## Option 3: Cloud Kubernetes (GKE, EKS, AKS)

### Google Cloud (GKE - FREE TIER)

```bash
# Install Google Cloud SDK
curl https://sdk.cloud.google.com | bash
exec -l $SHELL
gcloud init

# Create GKE cluster (1 free node after 30 days)
gcloud container clusters create dqm-cluster \
  --zone=us-central1-a \
  --num-nodes=1 \
  --enable-autoscaling \
  --min-nodes=1 \
  --max-nodes=3 \
  --enable-autorepair \
  --enable-autoupgrade

# Get credentials
gcloud container clusters get-credentials dqm-cluster --zone=us-central1-a

# Deploy using Helm
helm install dqm ./helm/dqm -n dqm

# Get external IP
kubectl get svc -n dqm
```

### AWS (EKS - FREE TIER)

```bash
# Install AWS CLI
curl "https://awscli.amazonaws.com/awscli-exe-linux-x86_64.zip" -o "awscliv2.zip"
unzip awscliv2.zip
sudo ./aws/install

# Configure AWS credentials
aws configure

# Create EKS cluster using eksctl
eksctl create cluster --name=dqm-cluster --region=us-east-1 --nodes=1

# Deploy using Helm
helm install dqm ./helm/dqm -n dqm

# Get load balancer URL
kubectl get svc -n dqm -w
```

### Azure (AKS - FREE TIER)

```bash
# Install Azure CLI
curl -sL https://aka.ms/InstallAzureCLIDeb | sudo bash

# Login
az login

# Create AKS cluster
az aks create \
  --resource-group dqm-rg \
  --name dqm-cluster \
  --node-count 1 \
  --enable-autoscaling \
  --min-count 1 \
  --max-count 3

# Get credentials
az aks get-credentials --resource-group dqm-rg --name dqm-cluster

# Deploy using Helm
helm install dqm ./helm/dqm -n dqm
```

## Common Kubectl Commands

```bash
# View resources
kubectl get pods -n dqm
kubectl get svc -n dqm
kubectl get pvc -n dqm
kubectl get hpa -n dqm

# Scale deployment
kubectl scale deployment dqm-backend -n dqm --replicas=5

# Port forward (local access)
kubectl port-forward -n dqm svc/dqm-backend 3000:3000
kubectl port-forward -n dqm svc/dqm-frontend 3001:3001

# Execute command in pod
kubectl exec -it -n dqm pod/dqm-postgres-0 -- psql -U dqm_user -d real_time_dqm

# View logs
kubectl logs -n dqm deployment/dqm-backend --tail=100 -f
kubectl logs -n dqm pod/dqm-postgres-0

# Describe resources for debugging
kubectl describe pod -n dqm dqm-backend-xxx
kubectl describe svc -n dqm dqm-backend

# Delete resources
kubectl delete deployment dqm-backend -n dqm
kubectl delete namespace dqm  # Deletes entire namespace
```

## Helm Commands

```bash
# Install
helm install dqm ./helm/dqm -n dqm

# Upgrade
helm upgrade dqm ./helm/dqm -n dqm

# Rollback
helm rollback dqm 1 -n dqm

# Uninstall
helm uninstall dqm -n dqm

# View values
helm values dqm -n dqm

# Dry-run to preview changes
helm install dqm ./helm/dqm -n dqm --dry-run --debug

# Test chart
helm lint ./helm/dqm
```

## Production Security Checklist

```bash
# Change all default passwords/secrets
kubectl edit secret dqm-secrets -n dqm

# Enable RBAC (Role-Based Access Control)
kubectl apply -f kubernetes/rbac.yaml

# Setup network policies
kubectl apply -f kubernetes/network-policy.yaml

# Configure resource quotas
kubectl apply -f kubernetes/resource-quota.yaml

# Setup pod security policies
kubectl apply -f kubernetes/pod-security-policy.yaml

# Enable TLS/HTTPS
kubectl apply -f kubernetes/cert-manager.yaml
```

## Monitoring & Logging

```bash
# Port forward to Prometheus
kubectl port-forward -n dqm svc/prometheus 9090:9090

# Port forward to Grafana
kubectl port-forward -n dqm svc/grafana 3000:3000

# View pod metrics
kubectl top pods -n dqm
kubectl top nodes

# Setup log aggregation
kubectl apply -f kubernetes/fluent-bit.yaml
```

## Troubleshooting

```bash
# Pod won't start
kubectl describe pod -n dqm <pod-name>
kubectl logs -n dqm <pod-name>
kubectl logs -n dqm <pod-name> --previous

# Database connection issues
kubectl exec -it -n dqm pod/dqm-backend-xxx -- env | grep DATABASE

# Check DNS resolution
kubectl run -it --rm debug --image=alpine --restart=Never -- nslookup dqm-postgres.dqm.svc.cluster.local

# Check persistent volume
kubectl get pvc -n dqm
kubectl describe pvc -n dqm dqm-postgres-pvc
```

## Scaling & Auto-scaling

```bash
# Manual scaling
kubectl scale deployment dqm-backend -n dqm --replicas=5

# Check HPA status
kubectl get hpa -n dqm
kubectl describe hpa dqm-backend-hpa -n dqm

# Monitor autoscaling
kubectl get hpa -n dqm -w
```

## Cost Optimization

- Use **free tier** offerings from cloud providers
- **Minikube** for local development (no cloud costs)
- **Spot instances** for non-critical workloads
- **Resource requests/limits** to prevent waste
- **Auto-scaling** to match demand

## Next Steps

1. Build Docker images: `docker build -t dqm-backend:latest backend/`
2. Choose deployment option (Minikube, Helm, or Cloud)
3. Deploy using provided manifests
4. Monitor using Prometheus + Grafana
5. Scale as needed with HPA

## Support Resources

- [Kubernetes Documentation](https://kubernetes.io/docs/)
- [Helm Documentation](https://helm.sh/docs/)
- [Minikube Documentation](https://minikube.sigs.k8s.io/docs/)
- [kubectl Cheat Sheet](https://kubernetes.io/docs/reference/kubectl/cheatsheet/)
