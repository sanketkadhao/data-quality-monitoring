#!/bin/bash

# DQM Kubernetes Deployment Script
# This script automates K8s deployment

set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}DQM Kubernetes Deployment${NC}"
echo -e "${GREEN}========================================${NC}"

# Function to print colored output
log_info() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

log_warn() {
    echo -e "${YELLOW}[WARN]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if kubectl is installed
if ! command -v kubectl &> /dev/null; then
    log_error "kubectl is not installed. Please install kubectl first."
    exit 1
fi

# Check if helm is installed
if ! command -v helm &> /dev/null; then
    log_warn "helm is not installed. You can still use raw manifests."
fi

# Menu
echo ""
echo "Choose deployment option:"
echo "1) Local Minikube"
echo "2) Raw Kubernetes Manifests"
echo "3) Helm Chart"
echo "4) Google Cloud (GKE)"
echo "5) AWS (EKS)"
echo "6) Azure (AKS)"
read -p "Enter choice [1-6]: " choice

case $choice in
    1)
        log_info "Starting Minikube..."
        if ! minikube status &> /dev/null; then
            minikube start --cpus 4 --memory 8192 --vm-driver docker
        fi

        log_info "Building Docker images..."
        docker build -t dqm-backend:latest backend/
        docker build -t dqm-frontend:latest frontend/

        log_info "Loading images into Minikube..."
        minikube image load dqm-backend:latest
        minikube image load dqm-frontend:latest

        log_info "Deploying to Minikube..."
        kubectl apply -f kubernetes/namespace-config.yaml
        kubectl apply -f kubernetes/postgres-statefulset.yaml
        kubectl apply -f kubernetes/redis-deployment.yaml
        kubectl apply -f kubernetes/backend-deployment.yaml
        kubectl apply -f kubernetes/frontend-deployment.yaml

        log_info "Waiting for pods to start (this may take a few minutes)..."
        kubectl wait --for=condition=ready pod -l app=dqm-backend -n dqm --timeout=300s

        MINIKUBE_IP=$(minikube ip)
        log_info "Minikube IP: $MINIKUBE_IP"
        log_info "Add to /etc/hosts: $MINIKUBE_IP dqm.example.com"
        log_info "Start tunnel in another terminal: minikube tunnel"
        log_info "Then access: http://dqm.example.com:3001"
        ;;
    2)
        log_info "Deploying using raw Kubernetes manifests..."
        kubectl apply -f kubernetes/namespace-config.yaml
        kubectl apply -f kubernetes/postgres-statefulset.yaml
        kubectl apply -f kubernetes/redis-deployment.yaml

        # Check if images exist
        if ! docker image inspect dqm-backend:latest &> /dev/null; then
            log_warn "Building Docker images..."
            docker build -t dqm-backend:latest backend/
        fi
        if ! docker image inspect dqm-frontend:latest &> /dev/null; then
            log_warn "Building Docker images..."
            docker build -t dqm-frontend:latest frontend/
        fi

        kubectl apply -f kubernetes/backend-deployment.yaml
        kubectl apply -f kubernetes/frontend-deployment.yaml
        kubectl apply -f kubernetes/ingress.yaml

        log_info "Deployment complete!"
        log_info "Check status: kubectl get all -n dqm"
        log_info "View logs: kubectl logs -n dqm deployment/dqm-backend -f"
        ;;
    3)
        if ! command -v helm &> /dev/null; then
            log_error "Helm is not installed."
            exit 1
        fi

        log_info "Installing Helm chart..."
        kubectl create namespace dqm --dry-run=client -o yaml | kubectl apply -f -

        # Create secrets
        log_warn "Creating secrets (use defaults or press Ctrl+C to customize)..."
        kubectl create secret generic dqm-secrets -n dqm \
          --from-literal=database-url='postgresql://dqm_user:dqm_password@dqm-postgres:5432/real_time_dqm' \
          --from-literal=redis-url='redis://:redis_password@dqm-redis:6379' \
          --from-literal=jwt-secret='change-this-in-production' \
          --from-literal=redis-password='redis_password' \
          --from-literal=postgres-password='dqm_password' \
          --dry-run=client -o yaml | kubectl apply -f -

        helm install dqm ./helm/dqm -n dqm

        log_info "Helm installation complete!"
        log_info "Check status: helm list -n dqm"
        log_info "View values: helm values dqm -n dqm"
        ;;
    4)
        log_info "Setting up Google Cloud (GKE)..."
        read -p "Enter project ID: " PROJECT_ID
        read -p "Enter cluster name: " CLUSTER_NAME
        read -p "Enter zone (default: us-central1-a): " ZONE
        ZONE=${ZONE:-us-central1-a}

        gcloud config set project $PROJECT_ID
        gcloud container clusters create $CLUSTER_NAME --zone=$ZONE --num-nodes=1
        gcloud container clusters get-credentials $CLUSTER_NAME --zone=$ZONE

        kubectl create namespace dqm
        helm install dqm ./helm/dqm -n dqm

        log_info "GKE Deployment complete!"
        log_info "Get service IP: kubectl get svc -n dqm"
        ;;
    5)
        log_info "Setting up AWS (EKS)..."
        read -p "Enter cluster name: " CLUSTER_NAME
        read -p "Enter region (default: us-east-1): " REGION
        REGION=${REGION:-us-east-1}

        eksctl create cluster --name=$CLUSTER_NAME --region=$REGION --nodes=1

        kubectl create namespace dqm
        helm install dqm ./helm/dqm -n dqm

        log_info "EKS Deployment complete!"
        log_info "Get service IP: kubectl get svc -n dqm"
        ;;
    6)
        log_info "Setting up Azure (AKS)..."
        read -p "Enter resource group: " RG
        read -p "Enter cluster name: " CLUSTER_NAME
        read -p "Enter region (default: eastus): " REGION
        REGION=${REGION:-eastus}

        az group create --name $RG --location $REGION
        az aks create --resource-group $RG --name $CLUSTER_NAME --node-count 1
        az aks get-credentials --resource-group $RG --name $CLUSTER_NAME

        kubectl create namespace dqm
        helm install dqm ./helm/dqm -n dqm

        log_info "AKS Deployment complete!"
        log_info "Get service IP: kubectl get svc -n dqm"
        ;;
    *)
        log_error "Invalid choice!"
        exit 1
        ;;
esac

log_info "Deployment initiated successfully!"
echo ""
log_info "Next steps:"
log_info "1. Check pod status: kubectl get pods -n dqm"
log_info "2. View logs: kubectl logs -n dqm deployment/dqm-backend"
log_info "3. Port forward: kubectl port-forward -n dqm svc/dqm-backend 3000:3000"
log_info "4. Access API docs: http://localhost:3000/api-docs"
