# Azure Secure Infrastructure Architecture

This document defines the production-ready, defense-in-depth **Microsoft Azure** architecture for the **E-Commerce Microservices Platform** (Storefront UI + 18 microservices).

## Design Goals

- **Public-Facing Application Entry:** Customers reach the Storefront UI (`ShopZone`) and API Gateway securely over HTTPS through **Azure Front Door + WAF** and **Azure Application Gateway (WAF v2)** / **NGINX Ingress Controller**.
- **Zero Public Exposure for Data & Control Services:** **Azure Blob Storage**, **Azure Key Vault**, **Azure Container Registry (ACR)**, and all **Databases** disable public network access and are reachable exclusively over **Azure Private Endpoints** inside an isolated **Azure Virtual Network (VNet)**.
- **Private AKS & Zero-Trust Identity:** **Azure Kubernetes Service (AKS)** runs in a dedicated VNet subnet using **Microsoft Entra Workload Identity** and **Key Vault CSI Secrets Store Driver** (no static credentials stored in pods or Git).
- **Full-Stack Monitoring & Security:** **Azure Monitor**, **Log Analytics**, **Container Insights**, and **Microsoft Defender for Cloud** complement the in-cluster observability stack (**Prometheus**, **Grafana**, **Loki**, **Fluent Bit**, **Jaeger / OpenTelemetry**, **Alertmanager**).

---

## Architecture Diagram

![Azure Secure Infrastructure Architecture](./azure-secure-architecture.svg)

```mermaid
flowchart TB
    USERS["Public Users - Web & Mobile"] --> DNS["Azure DNS & DDoS Protection Standard"]
    DNS --> AFD["Azure Front Door + Global WAF (OWASP CRS)"]

    subgraph AZ["Microsoft Azure Region"]
        subgraph VNET["Azure Virtual Network - 10.10.0.0/16"]
            subgraph SNET_ING["Ingress Subnet - 10.10.1.0/24 (NSG)"]
                AGW["Application Gateway v2 + Regional WAF (Public IP)"]
            end

            subgraph SNET_AKS["AKS Workload Subnet - 10.10.16.0/20 (NSG + NetworkPolicies)"]
                ING["NGINX Ingress Controller (Internal LB)"]
                UI["Storefront UI - Nginx (:3080)"]
                GW["API Gateway (:8080)"]
                SVCS["18 Microservices (Node.js / Python / Go + Kyverno Non-Root)"]
                ARGOCD["Argo CD GitOps Controller"]
                OBS["Prometheus / Grafana / Loki / Fluent Bit / Jaeger"]
            end

            subgraph SNET_MSG["Messaging Subnet - 10.10.32.0/22 (NSG)"]
                KAFKA["Azure Event Hubs (Kafka Protocol) / Strimzi Kafka"]
            end

            subgraph SNET_DATA["Private Data Subnet - 10.10.48.0/22 (NSG)"]
                PG["Azure Database for PostgreSQL Flexible Server (9 DBs)"]
                COSMOS["Azure Cosmos DB for MongoDB (5 DBs)"]
                REDIS["Azure Cache for Redis (Cart & Rate Limit)"]
                ES["Elasticsearch Cluster (Product Search)"]
                CH["ClickHouse Cluster (Analytics)"]
            end

            subgraph SNET_PE["Private Endpoints Subnet - 10.10.64.0/24 + Private DNS Zones"]
                PE_BLOB["Private Endpoint: Blob Storage"]
                PE_KV["Private Endpoint: Key Vault"]
                PE_ACR["Private Endpoint: Container Registry"]
            end
        end

        subgraph PAAS_PRIVATE["Private PaaS Resources (Public Access Disabled)"]
            BLOB["Azure Blob Storage (Media, Backups, Archived Logs)"]
            KV["Azure Key Vault (JWT Secrets, DB Creds, TLS Certs)"]
            ACR["Azure Container Registry Premium (Signed Images)"]
        end

        subgraph SEC_MON["Azure Monitoring, Identity & Security"]
            ID["Microsoft Entra ID & Managed Identities"]
            AM["Azure Monitor + Log Analytics + Container Insights"]
            DEF["Microsoft Defender for Cloud (Containers, Key Vault, Storage, DB)"]
        end
    end

    CICD["GitHub Actions CI/CD (Trivy, Gitleaks, Checkov, Helm)"] -->|OIDC Auth + Image Push| ACR

    AFD -->|HTTPS TLS 1.3| AGW
    AGW -->|Private TLS| ING
    ING --> UI
    ING --> GW
    UI --> GW
    GW --> SVCS

    SVCS -->|Async Events| KAFKA
    SVCS --> PG
    SVCS --> COSMOS
    SVCS --> REDIS
    SVCS --> ES
    SVCS --> CH

    SVCS -->|CSI Secrets + Workload Identity| PE_KV
    SVCS -->|HTTPS Private Link| PE_BLOB
    SNET_AKS -->|AcrPull via Managed Identity| PE_ACR

    PE_BLOB --- BLOB
    PE_KV --- KV
    PE_ACR --- ACR

    AGW -.->|TLS Cert Lookup| KV
    AGW -.->|WAF & Access Logs| AM
    SNET_AKS -.->|Metrics, Container Logs & Traces| AM
    OBS -.->|Remote Write & Alerts| AM
    KV -.->|Audit Logs| AM
    BLOB -.->|Storage Diagnostics| AM
    ACR -.->|Vulnerability & Pull Logs| DEF
    SNET_AKS -.->|Workload Identity| ID
```

---

## Network Segmentation & Subnets

| Subnet | CIDR Block | Hosted Components | Access & Security Controls |
|---|---|---|---|
| **Ingress Subnet** (`snet-appgw`) | `10.10.1.0/24` | Azure Application Gateway v2 (WAF) | Public IP allowed only on `443/TCP` from Azure Front Door service tag; NSG blocks all other inbound ports |
| **AKS Subnet** (`snet-aks`) | `10.10.16.0/20` | Private AKS Cluster (`storefront-ui`, `api-gateway`, 18 microservices, Argo CD, Observability) | No public node IPs; inbound allowed only from `snet-appgw`; Kubernetes `NetworkPolicy` + Kyverno non-root enforcement |
| **Messaging Subnet** (`snet-messaging`) | `10.10.32.0/22` | Event Hubs (Kafka endpoint) / Kafka brokers | Inbound `9092/9093` allowed only from `snet-aks` |
| **Data Subnet** (`snet-data`) | `10.10.48.0/22` | PostgreSQL Flexible Server, Cosmos DB, Redis, Elasticsearch, ClickHouse | Delegated / private subnet; inbound allowed only from `snet-aks` on DB ports (`5432`, `27017`, `6379`, `9200`, `8123`) |
| **Private Endpoints Subnet** (`snet-pe`) | `10.10.64.0/24` | Private Endpoints for Blob Storage, Key Vault, ACR (and PaaS DB Private Links) | `private_endpoint_network_policies_enabled`; resolved via **Azure Private DNS Zones** |

---

## Private Endpoint & PaaS Security Matrix

| Azure Service | Public Network Access | Private DNS Zone | Identity & Access Control | Purpose in Platform |
|---|---|---|---|---|
| **Azure Blob Storage** | **Disabled** | `privatelink.blob.core.windows.net` | Managed Identity + RBAC (`Storage Blob Data Contributor`), TLS 1.2+, CMK encryption | Product images, DB backups, archived `/var/log/ecommerce` logs |
| **Azure Key Vault** | **Disabled** | `privatelink.vaultcore.azure.net` | Workload Identity + RBAC (`Key Vault Secrets User`), Soft Delete & Purge Protection | `JWT_SECRET`, DB connection strings, TLS certificates for App Gateway |
| **Azure Container Registry (ACR)** | **Disabled** | `privatelink.azurecr.io` | AKS Kubelet Managed Identity (`AcrPull`), GitHub Actions OIDC (`AcrPush`) | Private container images for `storefront-ui` and all 18 microservices |
| **PostgreSQL Flexible Server** | **Disabled** | `privatelink.postgres.database.azure.com` | Private VNet integration / Private Link + TLS enforced | `auth_db`, `user_db`, `inventory_db`, `order_db`, `payment_db`, `shipping_db`, `coupon_db`, `pricing_db`, `return_db` |
| **Cosmos DB (MongoDB API)** | **Disabled** | `privatelink.mongo.cosmos.azure.com` | Private Endpoint + Key Vault connection string | `product_db`, `catalog_db`, `notification_db`, `review_db`, `wishlist_db` |
| **Azure Cache for Redis** | **Disabled** | `privatelink.redis.cache.windows.net` | Private Endpoint + TLS (`6380`) + AUTH token in Key Vault | `cart-service` sessions and `api-gateway` rate limiting |

---

## Monitoring & Observability Flow

1. **Edge & Network Telemetry:** Azure Front Door WAF logs, Application Gateway access/WAF logs, and VNet NSG Flow Logs stream directly to **Azure Monitor Log Analytics**.
2. **Cluster & Infrastructure Telemetry:** **Azure Monitor Container Insights** scrapes AKS node CPU/memory/disk and kubelet health, while **Microsoft Defender for Cloud** flags container CVEs (from ACR) and runtime anomalies.
3. **Application Metrics, Logs & Traces:**
   - **Prometheus** scrapes `/metrics` across all 18 services (`8080`, `3001`–`3017`) and **Grafana** visualizes golden signals.
   - **Fluent Bit** collects `/var/log/containers/*.log` and `/var/log/ecommerce/*.log` into **Loki** and forwards diagnostic streams to **Log Analytics** / **Blob Storage** for long-term retention.
   - **OpenTelemetry + Jaeger** captures end-to-end distributed traces across the API Gateway, microservices, databases, and Kafka.
