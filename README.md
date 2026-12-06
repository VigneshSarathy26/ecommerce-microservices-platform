# E-Commerce Microservices Platform

A cloud-native, scalable, and highly available E-commerce application built using **18 independent microservices**, an Amazon-inspired **Storefront UI**, multiple databases, event-driven architecture, containerization, Kubernetes, and DevSecOps practices.

The platform demonstrates real-world enterprise e-commerce architecture, including service discovery, distributed transactions, asynchronous messaging, centralized logging, monitoring, automated CI/CD, infrastructure as code, and multi-environment deployments.

---

## 1. Architecture Overview

The application follows a microservices architecture where each service owns its business capabilities and manages its own database.

### High-Level Architecture

```mermaid
flowchart TB
    U[Web / Mobile Users] --> CDN[CDN / WAF]
    CDN --> UI[Storefront UI - ShopZone]
    UI --> GW[API Gateway]
    CDN --> GW
    GW --> AUTH[Authentication Service]
    GW --> USER[User Service]
    GW --> PRODUCT[Product Service]
    GW --> CART[Cart Service]
    GW --> ORDER[Order Service]

    subgraph Microservices
        USER
        AUTH
        PRODUCT
        CART
        ORDER
        PAYMENT[Payment Service]
        INVENTORY[Inventory Service]
        SHIPPING[Shipping Service]
        NOTIFY[Notification Service]
        REVIEW[Review Service]
        WISHLIST[Wishlist Service]
        SEARCH[Search Service]
        COUPON[Coupon Service]
        PRICING[Pricing Service]
        CATALOG[Catalog Service]
        RETURN[Return Service]
        REFUND[Refund Service]
        ANALYTICS[Analytics Service]
    end

    ORDER --> BUS[Kafka / RabbitMQ]
    BUS --> PAYMENT
    BUS --> INVENTORY
    BUS --> SHIPPING
    BUS --> NOTIFY
    BUS --> ANALYTICS

    USER --> DB1[(PostgreSQL)]
    PRODUCT --> DB2[(MongoDB)]
    CART --> DB3[(Redis)]
    ORDER --> DB4[(PostgreSQL)]
    PAYMENT --> DB5[(PostgreSQL)]
    INVENTORY --> DB6[(PostgreSQL)]
    SEARCH --> DB7[(Elasticsearch)]
    ANALYTICS --> DB8[(ClickHouse)]
```

---

## 2. Microservices List

The platform consists of 18 independent microservices.

| # | Microservice | Runtime | Port | Responsibility | Database |
|---|---|---|---|---|---|
| 1 | API Gateway | Node.js / Express | `8080` | Request routing, rate limiting, JWT auth, UI static hosting | Redis (optional) |
| 2 | Authentication Service | Node.js / Express | `3001` | Login, registration, JWT, token refresh | PostgreSQL (`auth_db`) |
| 3 | User Service | Node.js / Express | `3002` | Customer profiles and addresses | PostgreSQL (`user_db`) |
| 4 | Product Service | Node.js / Express | `3003` | Product information, SKU & stock management | MongoDB (`product_db`) |
| 5 | Catalog Service | Node.js / Express | `3004` | Categories, brands, product catalog | MongoDB (`catalog_db`) |
| 6 | Inventory Service | Go | `3005` | Stock management and reservations | PostgreSQL (`inventory_db`) |
| 7 | Cart Service | Node.js / Express | `3006` | Shopping cart management | Redis |
| 8 | Order Service | Node.js / Express | `3007` | Order creation and lifecycle (Saga) | PostgreSQL (`order_db`) |
| 9 | Payment Service | Node.js / Express | `3008` | Payment processing, idempotency, refunds | PostgreSQL (`payment_db`) |
| 10 | Shipping Service | Go | `3009` | Shipment, delivery, tracking | PostgreSQL (`shipping_db`) |
| 11 | Notification Service | Python / FastAPI | `3010` | Email, SMS, push notifications | MongoDB (`notification_db`) |
| 12 | Review Service | Python / FastAPI | `3011` | Product ratings and reviews | MongoDB (`review_db`) |
| 13 | Wishlist Service | Node.js / Express | `3012` | Customer wishlists | MongoDB (`wishlist_db`) |
| 14 | Search Service | Python / FastAPI | `3013` | Product search, facets, and autocomplete | Elasticsearch |
| 15 | Coupon Service | Node.js / Express | `3014` | Discounts and coupon validation | PostgreSQL (`coupon_db`) |
| 16 | Pricing Service | Node.js / Express | `3015` | Dynamic pricing, tax, and shipping rules | PostgreSQL (`pricing_db`) |
| 17 | Return & Refund Service | Node.js / Express | `3016` | Returns, inspections, refund initiation | PostgreSQL (`return_db`) |
| 18 | Analytics Service | Python / FastAPI | `3017` | Sales, orders, and customer analytics | ClickHouse (`analytics_db`) |

**Note:** API Gateway is included in the 18 deployable components. Return and Refund are combined into one service. An additional `storefront-ui` Nginx container (`3080`) serves the Amazon-style frontend and proxies `/api/*` to the API Gateway (which also serves the UI at `/`).

---

## 3. Technology Stack

### Application Development

- **Frontend:** HTML5, CSS3, Vanilla JavaScript (`frontend/`, Nginx)
- **Node.js Services:** Node.js 22 / Express
- **Python Services:** Python 3.12 / FastAPI
- **Go Services:** Go 1.22 (`net/http`)
- **APIs & Protocols:** REST APIs, GraphQL (optional), gRPC (internal communication)

### Databases

- PostgreSQL – transactional data
- MongoDB – document-oriented data
- Redis – caching and shopping carts
- Elasticsearch – product search
- ClickHouse – analytical workloads

### Messaging and Event Streaming

- Apache Kafka
- RabbitMQ (optional)
- Schema Registry
- Transactional Outbox Pattern
- Dead Letter Queues

### Containerization and Orchestration

- Docker
- Kubernetes
- Helm
- NGINX Ingress Controller
- External DNS
- Cert-Manager

### CI/CD and GitOps

- GitHub Actions
- GitLab CI/CD
- Jenkins
- Argo CD
- Helm Charts
- Terraform

### Security and DevSecOps

- SonarQube – code quality
- Trivy – container vulnerability scanning
- Checkov – IaC scanning
- Gitleaks – secret detection
- OWASP Dependency-Check
- JFrog Artifactory – artifact management
- HashiCorp Vault / Azure Key Vault
- Kubernetes RBAC
- Network Policies
- OPA Gatekeeper / Kyverno

### Monitoring and Observability

- Prometheus
- Grafana
- Loki
- Fluent Bit
- OpenTelemetry
- Jaeger
- Alertmanager

### Cloud Platforms

- AWS
- Microsoft Azure
- Google Cloud Platform

---

## 4. Repository Structure

```text
ecommerce-microservices-platform/
│
├── frontend/
│   ├── index.html
│   ├── styles.css
│   ├── app.js
│   ├── nginx.conf
│   └── Dockerfile
│
├── services/
│   ├── api-gateway/
│   ├── authentication-service/
│   ├── user-service/
│   ├── product-service/
│   ├── catalog-service/
│   ├── inventory-service/
│   ├── cart-service/
│   ├── order-service/
│   ├── payment-service/
│   ├── shipping-service/
│   ├── notification-service/
│   ├── review-service/
│   ├── wishlist-service/
│   ├── search-service/
│   ├── coupon-service/
│   ├── pricing-service/
│   ├── return-refund-service/
│   └── analytics-service/
│
├── infrastructure/
│   ├── terraform/
│   │   ├── aws/
│   │   ├── azure/
│   │   └── gcp/
│   │
│   ├── kubernetes/
│   │   ├── namespaces/
│   │   ├── networking/
│   │   ├── storage/
│   │   └── policies/
│   │
│   └── databases/
│       ├── postgres/
│       ├── mongodb/
│       ├── redis/
│       ├── elasticsearch/
│       └── clickhouse/
│
├── deployments/
│   ├── helm/
│   │   ├── api-gateway/
│   │   ├── authentication-service/
│   │   └── ... (all 18 services)
│   │
│   ├── argocd/
│   └── environments/
│       ├── dev/
│       ├── staging/
│       └── production/
│
├── messaging/
│   ├── kafka/
│   ├── schemas/
│   └── event-contracts/
│
├── observability/
│   ├── prometheus/
│   ├── grafana/
│   ├── loki/
│   ├── jaeger/
│   └── alertmanager/
│
├── security/
│   ├── policies/
│   ├── sonarqube/
│   ├── trivy/
│   └── gitleaks/
│
├── tests/
│   ├── e2e/
│   ├── performance/
│   ├── security/
│   └── test-data/
│
├── .github/
│   └── workflows/
│       ├── ci.yml
│       ├── test.yml
│       ├── security-scan.yml
│       ├── docker-build.yml
│       └── deploy.yml
│
├── scripts/
│   ├── dev-up.sh
│   ├── dev-down.sh
│   ├── run-all-tests.sh
│   └── seed-data.sh
│
├── docs/
│   ├── architecture.md
│   ├── azure-architecture.md
│   ├── azure-secure-architecture.svg
│   ├── api-reference.md
│   └── runbook.md
│
├── logs/                  # Host-mounted application logs (<service>.log)
│
├── .env.example
├── .gitignore
├── docker-compose.yml
├── package.json
├── playwright.config.js
└── README.md
```

---

## 5. Database Architecture

This project implements the **Database-per-Service Pattern**.

Each microservice owns its database schema and controls its data access.

| Database | Services | Purpose |
|---|---|---|
| PostgreSQL | Auth, User, Inventory, Order, Payment, Shipping, Coupon, Pricing, Return/Refund | Relational transactions |
| MongoDB | Product, Catalog, Notification, Review, Wishlist | Flexible document storage |
| Redis | Cart, API Gateway | Cache and fast access |
| Elasticsearch | Search | Full-text search and filtering |
| ClickHouse | Analytics | Large-scale analytical queries |

### Database Design Principles

- Independent database ownership.
- No direct database access between microservices.
- Service-to-service communication through APIs and events.
- Independent database migrations.
- Data consistency using Saga Pattern.
- Eventual consistency for distributed workflows.
- Database backups and point-in-time recovery.
- Encryption at rest and in transit.

---

## 6. Event-Driven Architecture

Apache Kafka is used for asynchronous communication.

### Example: Order Processing Workflow

```mermaid
flowchart TD
    A[Customer Places Order] --> B[Order Service]
    B --> C[OrderCreated Event]
    C --> D[Kafka]
    D --> E[Inventory Service]
    E --> F[Stock Reserved]
    F --> G[Payment Service]
    G --> H{Payment Successful?}
    H -->|Yes| I[PaymentCompleted Event]
    H -->|No| J[PaymentFailed Event]
    I --> K[Shipping Service]
    K --> L[Shipment Created]
    L --> M[Notification Service]
    J --> N[Release Inventory]
    N --> O[Cancel Order]
```

### Example Kafka Events

- OrderCreated
- OrderConfirmed
- OrderCancelled
- PaymentInitiated
- PaymentCompleted
- PaymentFailed
- InventoryReserved
- InventoryReleased
- ShipmentCreated
- DeliveryCompleted
- RefundInitiated
- RefundCompleted

---

## 7. Local Development Setup

### Prerequisites

- Docker
- Docker Compose
- Git
- Node.js / Python / Go (depending on service)
- kubectl
- Helm

### Clone Repository

```bash
git clone https://github.com/<your-username>/ecommerce-microservices-platform.git
cd ecommerce-microservices-platform
cp .env.example .env
```

### Start Infrastructure & Microservices

```bash
docker compose up -d --build
```

> **Port Override Tip:** If port `8080` is already in use on your host, set `API_GATEWAY_PORT=8088` (or `FRONTEND_PORT=3080`) in `.env` or your shell before running `docker compose up -d`.

### Application & Dashboard URLs

| Component | URL |
|---|---|
| Storefront UI (Nginx) | http://localhost:3080 |
| API Gateway & Storefront UI | http://localhost:8080 |
| API Gateway Health / Routes | http://localhost:8080/health , http://localhost:8080/api/gateway/routes |
| Grafana Dashboards (`admin` / `admin`) | http://localhost:3000 |
| Prometheus | http://localhost:9090 |
| Loki | http://localhost:3100 |
| Jaeger UI | http://localhost:16686 |

### Helper Scripts

```bash
./scripts/dev-up.sh        # Start Compose stack
./scripts/seed-data.sh     # Seed demo users, products, inventory, and coupons
./scripts/run-all-tests.sh # Run unit/integration tests across Node.js, Go, and Python services
./scripts/dev-down.sh      # Stop Compose stack
```

### Verify Containers

```bash
docker compose ps
```

### View Logs

```bash
docker compose logs -f
```

### Stop Infrastructure

```bash
docker compose down
```

---

## 8. CI/CD Pipeline

Each microservice follows an independent CI/CD pipeline.

### Pipeline Workflow

```mermaid
flowchart TD
    A[Developer Push] --> B[GitHub Actions]
    B --> C[Checkout Source]
    C --> D[Unit Tests]
    D --> E[SonarQube]
    E --> F[Gitleaks]
    F --> G[Trivy Dependency Scan]
    G --> H[Docker Build]
    H --> I[Container Scan]
    I --> J[Push to JFrog]
    J --> K[Update Helm Values]
    K --> L[Argo CD]
    L --> M[Kubernetes Deployment]
    M --> N[Smoke Tests]
    N --> O[Monitoring and Alerts]
```

### CI/CD Features

- Automated unit and integration testing.
- Code quality gates.
- Secret scanning.
- Dependency vulnerability scanning.
- Docker image scanning.
- Artifact versioning.
- Automated deployment.
- Blue-green and canary deployment.
- Automated rollback.
- Environment-specific approvals.

---

## 9. Kubernetes Deployment

The application is deployed on Kubernetes.

### Kubernetes Components

- EKS / AKS / GKE
- Deployments
- Services
- ConfigMaps
- Secrets
- Horizontal Pod Autoscaler
- Pod Disruption Budgets
- Ingress Controller
- Network Policies
- Persistent Volumes
- StatefulSets for suitable stateful workloads

### Namespace Strategy

```text
ecommerce-dev
ecommerce-staging
ecommerce-production
monitoring
logging
security
argocd
```

### Deployment Commands

```bash
kubectl create namespace ecommerce-dev

helm upgrade --install order-service \
  ./deployments/helm/order-service \
  --namespace ecommerce-dev
```

### Verify Deployment

```bash
kubectl get pods -n ecommerce-dev

kubectl get services -n ecommerce-dev

kubectl get deployments -n ecommerce-dev
```

---

## 10. Monitoring and Observability

The platform uses the three pillars of observability.

| Pillar | Technology | Purpose |
|---|---|---|
| Metrics | Prometheus | CPU, memory, request metrics |
| Visualization | Grafana | Dashboards |
| Logs | Loki | Centralized application logs |
| Tracing | OpenTelemetry + Jaeger | Distributed request tracing |
| Alerting | Alertmanager | Incident notifications |

### Application Log Paths

All 18 microservices and `storefront-ui` emit logs to both `stdout` and a file path controlled by `LOG_DIR` (default `/var/log/ecommerce`) or `LOG_FILE`:

| Environment | Container Path | Host / Collector Path |
|---|---|---|
| **Microservices (Node.js, Python, Go)** | `/var/log/ecommerce/<service>.log` | `./logs/<service>.log` (Docker Compose) / `emptyDir` + Fluent Bit (Kubernetes) |
| **Storefront UI (Nginx)** | `/var/log/ecommerce/storefront-ui.access.log` & `.error.log` | `./logs/storefront-ui.access.log` & `.error.log` |
| **Centralized Aggregation** | Loki (`:3100`) | Fluent Bit ([fluent-bit.conf](file:///D:/repositories/ecommerce-microservices-platform/observability/loki/fluent-bit.conf)) tails `/var/log/containers/*.log` and `/var/log/ecommerce/*.log` |

### Key Monitoring Metrics

- API response time.
- Request throughput.
- HTTP 4xx and 5xx errors.
- Database connections.
- Kafka consumer lag.
- Pod CPU and memory.
- Container restart count.
- Order processing latency.
- Payment failure rate.
- Inventory reservation failures.

### SRE Practices

- Service Level Indicators (SLIs).
- Service Level Objectives (SLOs).
- Error budgets.
- Distributed tracing.
- Incident management.
- Root cause analysis.
- Automated recovery.

---

## 11. Security Architecture

Security is implemented across the application, infrastructure, and deployment layers.

- OAuth2 / OpenID Connect authentication.
- JWT-based authorization.
- TLS encryption.
- Kubernetes RBAC.
- Network segmentation.
- Secrets management.
- Container image scanning.
- Infrastructure security scanning.
- API rate limiting.
- Database encryption.
- Audit logging.
- Runtime security monitoring.
- Non-root containers.
- Admission control policies.

---

## 12. High Availability and Disaster Recovery

### High Availability

- Multi-replica microservices.
- Kubernetes node pools across availability zones.
- Database replication.
- Redis high availability.
- Kafka replication.
- Load balancing.
- Health checks and readiness probes.
- Autoscaling.

### Disaster Recovery

- Automated database backups.
- Point-in-time recovery.
- Cross-region backup copies.
- Infrastructure recreation through Terraform.
- Kubernetes GitOps-based recovery.
- Documented failover and failback procedures.

RPO and RTO targets should be defined according to business requirements and validated through regular recovery exercises.

---

## 13. Implementation Roadmap

| Phase | Implementation | Deliverable |
|---|---|---|
| 1 | Microservices development | 18 services |
| 2 | Database integration | Database-per-service |
| 3 | API Gateway and security | Secure API layer |
| 4 | Kafka integration | Event-driven workflows |
| 5 | Dockerization | Containerized application |
| 6 | CI/CD automation | Automated build pipelines |
| 7 | Kubernetes | Container orchestration |
| 8 | Terraform | Cloud infrastructure |
| 9 | Argo CD | GitOps deployments |
| 10 | DevSecOps | Security automation |
| 11 | Observability | Monitoring and tracing |
| 12 | HA and DR | Production readiness |

---

## 14. Key Learning Outcomes

This project demonstrates practical experience in:

- Designing enterprise microservices architecture.
- Implementing 18 independent application services.
- Database-per-service architecture.
- Distributed transactions and Saga Pattern.
- Event-driven communication using Kafka.
- Docker and Kubernetes orchestration.
- Multi-cloud infrastructure automation.
- GitOps and continuous delivery.
- DevSecOps implementation.
- Application and infrastructure security.
- Production monitoring and observability.
- Site reliability engineering.
- High availability and disaster recovery.

---

## 15. Future Enhancements

- AI-powered product recommendations.
- Real-time fraud detection.
- ML-based demand forecasting.
- Dynamic pricing engine.
- AI customer support chatbot.
- Multi-region active-active architecture.
- Service mesh using Istio.
- Automated incident remediation.
- FinOps dashboards and cost optimization.

---

## 16. Project Status

**Project Type:** Enterprise E-commerce Microservices Platform  
**Architecture:** Microservices + Event-Driven Architecture  
**Frontend:** Amazon-style Storefront UI (`ShopZone`, `frontend/` via Nginx + API Gateway)  
**Services:** 18 (12 Node.js/Express, 4 Python/FastAPI, 2 Go)  
**Database Strategy:** Database per Service  
**Containerization:** Docker + Docker Compose  
**Orchestration:** Kubernetes + Helm  
**CI/CD:** GitHub Actions  
**GitOps:** Argo CD  
**Infrastructure:** Terraform (AWS, Azure, GCP)  
**Observability:** Prometheus, Grafana, Loki, OpenTelemetry, Jaeger, Alertmanager

> All 18 microservices, the Storefront UI, infrastructure/GitOps manifests, observability configs, security policies, and test suites are scaffolded in this repository. Production readiness depends on installing dependencies, running the test suites in your target environment, and configuring production secrets and cloud credentials.

---

## 17. Testing Strategy

The platform follows a testing pyramid to ensure application quality at every stage of development.

### Testing Pyramid

```text
        /\
       /  \       E2E Testing (Playwright / Cypress)
      /----\
     /      \     Integration & Contract (Testcontainers / Pact)
    /--------\
   /          \   Unit Testing (Jest / Pytest / Go Test)
  /------------\
```

> More unit tests, fewer broad end-to-end tests.

| Testing Type | Purpose | Tools |
|---|---|---|
| Unit Testing | Validate individual functions and business logic | Jest, Pytest, Go Test |
| Integration Testing | Validate database, cache, and messaging integrations | Testcontainers |
| API Testing | Validate REST and GraphQL endpoints | Postman, Newman, REST Assured |
| Contract Testing | Validate communication between services | Pact |
| E2E Testing | Validate complete customer journeys | Playwright, Cypress |
| Performance Testing | Validate scalability and response time | k6, JMeter |
| Security Testing | Detect vulnerabilities and insecure APIs | OWASP ZAP, Trivy |
| Smoke Testing | Validate deployment health | Postman, pytest |

### 17.1 Testing Tools by Microservice

| Microservice | Unit Testing | Integration Testing | E2E Scenarios |
|---|---|---|---|
| API Gateway | Jest | Gateway routing and Redis | API routing and authentication |
| Authentication | Jest / Pytest | PostgreSQL | Registration and login |
| User | Jest / Pytest | PostgreSQL | Profile and address management |
| Product | Jest / Pytest | MongoDB | Product creation and retrieval |
| Catalog | Jest / Pytest | MongoDB | Category browsing |
| Inventory | Go Test / Jest | PostgreSQL | Stock reservation |
| Cart | Jest | Redis | Add, update, and remove cart items |
| Order | Jest / Pytest | PostgreSQL + Kafka | Order placement and cancellation |
| Payment | Jest / Pytest | PostgreSQL + payment sandbox | Successful and failed payment |
| Shipping | Go Test / Jest | PostgreSQL | Shipment tracking |
| Notification | Jest / Pytest | MongoDB + Kafka | Email and SMS notification |
| Review | Jest / Pytest | MongoDB | Submit and retrieve reviews |
| Wishlist | Jest / Pytest | MongoDB | Add and remove wishlist items |
| Search | Jest / Pytest | Elasticsearch | Product search and filtering |
| Coupon | Jest / Pytest | PostgreSQL | Coupon validation |
| Pricing | Jest / Pytest | PostgreSQL | Price and discount calculation |
| Return & Refund | Jest / Pytest | PostgreSQL + Kafka | Return and refund lifecycle |
| Analytics | Python / Go Test | ClickHouse + Kafka | Order analytics and reporting |

### 17.2 Test Dependencies and Prerequisites

Per-service **unit, integration, contract, and service-level E2E tests** use built-in in-memory repository and event-bus adapters, so they run standalone without external databases or Kafka. **Full-platform Playwright E2E, k6 performance, and API security tests** require the Docker Compose stack to be running.

#### System Prerequisites

| Tool | Required Version | Used For |
|---|---|---|
| **Node.js & npm** | `>= 22.0.0` | 12 Node.js microservices (Jest + Supertest) and root Playwright E2E suite |
| **Python & pip** | `3.12+` | 4 Python/FastAPI microservices (Pytest + FastAPI `TestClient`) |
| **Go** | `1.22+` | 2 Go microservices (`go test` + `httptest`) |
| **Docker & Docker Compose** | Latest | Live cross-service Playwright E2E, k6 performance, and security checks |
| **k6** *(optional)* | Latest | Load and stress scripts in `tests/performance/` |
| **Bash & curl** *(optional)* | Standard | Helper scripts (`scripts/run-all-tests.sh`, `scripts/seed-data.sh`, `tests/security/api-security/security-checks.sh`) |

#### Package Dependencies by Runtime

- **Root E2E Suite ([package.json](file:///D:/repositories/ecommerce-microservices-platform/package.json)):**
  - `@playwright/test@^1.49.0` and Chromium browser binary (`npx playwright install chromium`)
- **12 Node.js Services (`services/<node-service>/package.json`):**
  - **Test dependencies (`devDependencies`):** `jest@^29.7.0`, `supertest@^7.0.0`
  - **Runtime dependencies:** `express` (`^4.19.2` / `^4.21.0`), `cors@^2.8.5`, `helmet` (`^7.1.0` / `^8.0.0`)
  - **Data/Messaging drivers:** `pg` (`^8.12.0` / `^8.13.0`), `mongodb` (`^6.8.0` / `^6.9.0`), `ioredis@^5.4.1`, `kafkajs@^2.2.4`
- **4 Python / FastAPI Services (`services/<python-service>/requirements.txt`):**
  - **Shared:** `fastapi==0.115.0`, `uvicorn[standard]==0.30.6`, `pydantic==2.9.2`, `httpx==0.27.2` *(required by FastAPI `TestClient`)*, `pytest==8.3.3`
  - **Service-specific:** `pymongo==4.9.1` (`notification-service`, `review-service`), `elasticsearch==8.15.1` (`search-service`), `clickhouse-connect==0.8.6` (`analytics-service`), `kafka-python-ng==2.2.2` (`notification-service`, `search-service`, `analytics-service`)
- **2 Go Services (`services/<go-service>/go.mod`):**
  - `go 1.22` standard library only (`net/http`, `net/http/httptest`, `testing`) — no external Go modules required.

#### Quick-Install Dependencies

**Bash (Linux / macOS / Git Bash / WSL):**

```bash
# 1. Root Playwright E2E dependencies
npm install
npx playwright install chromium

# 2. All 12 Node.js microservices
for dir in services/*/; do
  if [ -f "${dir}package.json" ]; then (cd "$dir" && npm install); fi
done

# 3. All 4 Python microservices (recommended inside a virtualenv)
for svc in notification-service review-service search-service analytics-service; do
  pip install -r "services/${svc}/requirements.txt"
done
```

**PowerShell (Windows):**

```powershell
# 1. Root Playwright E2E dependencies
npm install
npx playwright install chromium

# 2. All 12 Node.js microservices
Get-ChildItem services -Directory | Where-Object { Test-Path "$($_.FullName)\package.json" } | ForEach-Object {
  Push-Location $_.FullName; npm install; Pop-Location
}

# 3. All 4 Python microservices
foreach ($svc in @("notification-service","review-service","search-service","analytics-service")) {
  pip install -r "services\$svc\requirements.txt"
}
```

#### Run All Service Test Suites at Once

```bash
# Run Go, Python, and Node.js unit/integration/contract/service-e2e suites
./scripts/run-all-tests.sh

# Also include root Playwright E2E tests (requires running Docker Compose stack)
RUN_E2E=true ./scripts/run-all-tests.sh
```

### 17.3 Linting and Code Quality

Linting, formatting, and static policy validation run in CI via [.github/workflows/ci.yml](file:///D:/repositories/ecommerce-microservices-platform/.github/workflows/ci.yml), [.github/workflows/security-scan.yml](file:///D:/repositories/ecommerce-microservices-platform/.github/workflows/security-scan.yml), and [.github/workflows/test.yml](file:///D:/repositories/ecommerce-microservices-platform/.github/workflows/test.yml), and can also be run locally before pushing.

#### Linting Tools & Targets

| Layer | Tool / Command | Target Paths | Config / Workflow |
|---|---|---|---|
| **Helm Charts** | `helm lint` | `deployments/helm/*` (18 charts) | [ci.yml](file:///D:/repositories/ecommerce-microservices-platform/.github/workflows/ci.yml) |
| **Terraform** | `terraform fmt -check -recursive` | `infrastructure/terraform/{aws,azure,gcp}` | [ci.yml](file:///D:/repositories/ecommerce-microservices-platform/.github/workflows/ci.yml) |
| **Kubernetes Policies** | `helm template` + `conftest test` | Rendered manifests vs OPA policy | [opa-non-root.rego](file:///D:/repositories/ecommerce-microservices-platform/security/policies/opa-non-root.rego) |
| **IaC Security Lint** | `checkov` | `infrastructure/` (Terraform & K8s) | [security-scan.yml](file:///D:/repositories/ecommerce-microservices-platform/.github/workflows/security-scan.yml) |
| **Vulnerability & Misconfig** | `trivy fs` | Repository filesystem | [trivy.yaml](file:///D:/repositories/ecommerce-microservices-platform/security/trivy/trivy.yaml) |
| **Secret Lint** | `gitleaks` | Full git history | [.gitleaks.toml](file:///D:/repositories/ecommerce-microservices-platform/security/gitleaks/.gitleaks.toml) |
| **Static Code Quality** | `sonar-scanner` | `services/`, `tests/` | [sonar-project.properties](file:///D:/repositories/ecommerce-microservices-platform/security/sonarqube/sonar-project.properties) |
| **Go Services** | `gofmt -l .`, `go vet ./...` | `inventory-service`, `shipping-service` | Built into Go `1.22+` |
| **Python Services** | `ruff check` / `python -m compileall` | `notification`, `review`, `search`, `analytics` | Optional `pip install ruff` |
| **Node.js & Frontend** | `node --check` / `eslint` | 12 Node.js services + `frontend/app.js` | Built into Node `22+` / optional `eslint` |
| **Compose & JSON Schemas** | `docker compose config --quiet`, `JSON.parse` | `docker-compose.yml`, `messaging/schemas/*.json` | [test.yml](file:///D:/repositories/ecommerce-microservices-platform/.github/workflows/test.yml) |

#### Step-by-Step Local Linting Commands

**1. Infrastructure, Helm, Terraform & OPA Policy Linting (Bash):**

```bash
# Lint all 18 Helm charts
for chart in deployments/helm/*; do
  helm lint "$chart"
done

# Check Terraform formatting across AWS, Azure, and GCP
for dir in infrastructure/terraform/aws infrastructure/terraform/azure infrastructure/terraform/gcp; do
  terraform -chdir="$dir" fmt -check -recursive
done

# Validate rendered Kubernetes manifests against OPA non-root policy
for chart in deployments/helm/*; do
  helm template "$chart" | conftest test -p security/policies/opa-non-root.rego -
done

# Validate Docker Compose syntax and JSON event schemas
docker compose -f docker-compose.yml config --quiet
node -e '
  const fs = require("fs");
  for (const f of fs.readdirSync("messaging/schemas")) {
    JSON.parse(fs.readFileSync("messaging/schemas/" + f, "utf8"));
  }
  console.log("All messaging schemas valid.");
'
```

**2. Application Code Linting & Static Checks (Bash):**

```bash
# Go formatting & static analysis
for svc in inventory-service shipping-service; do
  (cd "services/${svc}" && test -z "$(gofmt -l .)" && go vet ./...)
done

# Python lint (using Ruff if installed, plus bytecode syntax check)
for svc in notification-service review-service search-service analytics-service; do
  (cd "services/${svc}" && python -m compileall -q src tests)
  command -v ruff >/dev/null 2>&1 && (cd "services/${svc}" && ruff check src tests)
done

# Node.js & Frontend syntax check (plus optional ESLint)
find services -path "*/src/*.js" -o -path "*/src/**/*.js" | xargs -n1 node --check
node --check frontend/app.js
```

**3. Windows PowerShell Linting Checks:**

```powershell
# Lint all 18 Helm charts
Get-ChildItem deployments\helm -Directory | ForEach-Object { helm lint $_.FullName }

# Check Terraform formatting
foreach ($dir in @("infrastructure\terraform\aws","infrastructure\terraform\azure","infrastructure\terraform\gcp")) {
  terraform -chdir="$dir" fmt -check -recursive
}

# Validate all JSON configs and schemas
Get-ChildItem -Recurse -Filter *.json -File | ForEach-Object {
  Get-Content $_.FullName -Raw | ConvertFrom-Json | Out-Null
}

# Go vet + formatting check
foreach ($svc in @("inventory-service","shipping-service")) {
  Push-Location "services\$svc"; gofmt -l .; go vet ./...; Pop-Location
}

# Node.js & Frontend syntax check
Get-ChildItem services -Recurse -Filter *.js | Where-Object { $_.FullName -notmatch "node_modules" } | ForEach-Object {
  node --check $_.FullName
}
node --check frontend\app.js
```

**4. Security & IaC Scanners (Optional Local Run):**

```bash
gitleaks detect --config security/gitleaks/.gitleaks.toml --verbose
trivy fs --config security/trivy/trivy.yaml .
checkov -d infrastructure --framework terraform,kubernetes
```

### 17.4 Unit Testing

Unit tests validate individual functions, domain services, pricing/coupon calculations, state machines, and validation rules without depending on external infrastructure.

**Where Unit Tests Live:**
- **Node.js (12 services):** `services/<service>/tests/unit/*.test.js` (Jest)
- **Python (4 services):** `services/<service>/tests/unit/test_*_service.py` (Pytest)
- **Go (2 services):** `services/<service>/tests/*_test.go` (`go test`)

**How to Run Unit Tests:**

```bash
# Single Node.js service (unit tests only, or with coverage)
cd services/order-service
npm run test:unit
npx jest tests/unit --coverage

# Single Python service
cd services/notification-service
pytest tests/unit -v

# Single Go service
cd services/inventory-service
go test -v ./...
```

```powershell
# PowerShell: run unit tests across all 12 Node.js services
Get-ChildItem services -Directory | Where-Object { Test-Path "$($_.FullName)\package.json" } | ForEach-Object {
  Write-Host "=== $($_.Name) ==="
  Push-Location $_.FullName; npm run test:unit; Pop-Location
}
```

**Example: Order Service (Jest)**

```javascript
describe("Order Service", () => {
  test("should calculate order total", () => {
    const items = [
      { price: 1000, quantity: 2 },
      { price: 500, quantity: 1 }
    ];

    const total = items.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );

    expect(total).toBe(2500);
  });

  test("should reject empty orders", () => {
    const items = [];

    expect(items.length).toBe(0);
  });
});
```

**Unit Testing Coverage:**

- Business logic validation
- Input validation
- Error handling
- Exception handling
- Authentication and authorization rules
- Pricing calculations
- Inventory calculations
- Coupon validation
- Payment status transitions

> **Recommended initial coverage target:** 80% line coverage, with additional branch coverage targets for critical business logic.

### 17.5 Integration Testing

Integration testing verifies HTTP routes, middleware, validation, error handling, database adapters, and Kafka event publishing/consumption.

**How Integration Tests Are Implemented in This Repo:**
- **Node.js (12 services):** `services/<service>/tests/integration/*.test.js` exercise the full Express app via `supertest(app)` with in-memory database/Kafka adapters (or live `DATABASE_URL` / `MONGO_URI` / `REDIS_HOST` / `KAFKA_BROKERS` when provided).
- **Python (4 services):** `services/<service>/tests/integration/test_*_api.py` exercise FastAPI endpoints via `fastapi.testclient.TestClient` (`httpx`).
- **Go (2 services):** `services/<service>/tests/*_test.go` test HTTP handlers end-to-end via `net/http/httptest`.

**How to Run Integration Tests:**

```bash
# Node.js service integration tests (standalone with in-memory adapters)
cd services/order-service
npm run test:integration

# Python service integration tests
cd services/search-service
pytest tests/integration -v

# Go service handler + service tests
cd services/shipping-service
go test -v ./tests/...
```

To run integration checks against real backing infrastructure:

```bash
docker compose up -d postgres mongodb redis elasticsearch clickhouse kafka
./scripts/seed-data.sh
```

**Example: Order Service Integration Testing**

```text
Order Service
     |
     ├── PostgreSQL
     |
     ├── Kafka
     |
     └── Inventory Service
```

**Test Scenarios:**

1. Create an order and persist it in PostgreSQL.
2. Publish `OrderCreated` event to Kafka.
3. Verify Inventory Service receives the event.
4. Reserve inventory successfully.
5. Verify order status changes.
6. Test database rollback on transaction failure.
7. Test Kafka retry and dead-letter handling.

**Recommended Tools:**

- Testcontainers
- Jest / Pytest
- Docker Compose
- WireMock

### 17.6 Contract Testing

Contract tests verify that API responses, error payloads, and asynchronous Kafka event schemas remain backward-compatible between producers and consumers.

**What Is Tested in This Repo:**
- **HTTP & Error Contracts (`services/<node-service>/tests/contract/*.contract.test.js`):** Verifies response envelopes, required fields, data types, status codes, and standard `{ error: { code, message } }` error format across all 12 Node.js services.
- **Event Schema Contracts (`messaging/schemas/*.schema.json`):** Validates Kafka event payloads (`OrderCreated`, `PaymentCompleted`, `InventoryReserved`, `ShipmentCreated`, `RefundInitiated`) emitted via `eventBus` (`topic`, `eventId`, `eventType`, `occurredAt`, `data`).

**How to Run Contract Tests:**

```bash
# Single Node.js service
cd services/order-service
npm run test:contract
```

```powershell
# PowerShell: run contract tests across all 12 Node.js services
Get-ChildItem services -Directory | Where-Object { Test-Path "$($_.FullName)\package.json" } | ForEach-Object {
  Write-Host "=== $($_.Name) Contract ==="
  Push-Location $_.FullName; npm run test:contract; Pop-Location
}
```

### 17.7 End-to-End (E2E) Testing

E2E tests validate complete business workflows across two levels:

1. **Service-Level E2E (`services/<node-service>/tests/e2e/*.spec.js`):** Multi-step API lifecycle tests per Node.js service using Jest + Supertest (no Docker required):
   ```bash
   cd services/order-service
   npm run test:e2e
   ```
2. **Full-Platform & UI E2E (`tests/e2e/*.spec.js`):** Cross-service and browser tests using Playwright (`@playwright/test`) against the running Docker Compose stack (`http://localhost:8080` / `http://localhost:3080`):
   - `customer-registration.spec.js` — Register, login, JWT verification, invalid credentials rejection
   - `product-search.spec.js` — Keyword search, catalog listing, SKU stock lookup
   - `shopping-cart.spec.js` — Authenticated cart add/update/delete workflow
   - `successful-purchase.spec.js` — Registration -> coupon validation -> inventory reserve -> order -> payment -> shipment tracking
   - `payment-failure.spec.js` — Payment failure + inventory release compensation flow
   - `return-refund.spec.js` — Order delivery -> return request -> approval -> refund initiation
   - `storefront-ui.spec.js` — Browser UI journey on ShopZone (sign-in, search `Laptop`, Add to Cart, Checkout, Order Summary)

**How to Run Full-Platform Playwright E2E Tests:**

```bash
# 1. Start the full platform
docker compose up -d --build

# 2. Seed sample users, products, inventory, and coupons
./scripts/seed-data.sh

# 3. Install Playwright dependencies (first time only)
npm install
npx playwright install chromium

# 4. Run all Playwright E2E specs (defaults to BASE_URL=http://localhost:8080)
npx playwright test

# Optional: run a single UI test in headed mode or against a custom port
BASE_URL=http://localhost:3080 npx playwright test tests/e2e/storefront-ui.spec.js --headed
```

#### E2E Scenario 1: Successful Purchase (Happy Path)

1. Customer registers and logs in.
2. Browses products and searches for an item.
3. Adds product to wishlist or shopping cart.
4. Applies discount coupon.
5. Checks product availability.
6. Places an order.
7. Completes payment through payment sandbox.
8. Inventory gets reserved.
9. Shipping order gets created.
10. Notification is sent.
11. Customer tracks shipment and receives delivery confirmation.

**Expected result:** Order successfully delivered.

#### E2E Scenario 2: Payment Failure

```text
Customer Places Order
        |
        v
Order Service
        |
        v
Payment Service
        |
        v
Payment Failed
        |
        v
PaymentFailed Event
        |
        v
Order Cancellation
        |
        v
Inventory Release
        |
        v
Customer Notification
```

**Expected Results:**

- Payment status is `FAILED`.
- Order is cancelled or moved to the appropriate failure state.
- Reserved inventory is released.
- Customer receives a failure notification.
- Duplicate events do not cause duplicate refunds or stock releases.

#### E2E Scenario 3: Return and Refund

- Customer requests a product return.
- Return Service validates eligibility.
- Shipping pickup is scheduled.
- Returned product is inspected.
- Refund is initiated.
- Payment Service processes refund.
- Customer receives refund confirmation.

#### Playwright Example

```javascript
import { test, expect } from '@playwright/test';

test('Customer should complete an order', async ({ page }) => {
  await page.goto('http://localhost:8080');

  await page.getByLabel('Email').fill('test@example.com');
  await page.getByLabel('Password').fill('Test@12345');

  await page.getByRole('button', { name: 'Login' }).click();

  await page.getByPlaceholder('Search products')
    .fill('Laptop');

  await page.getByRole('button', { name: 'Search' }).click();

  await page.getByRole('button', {
    name: 'Add to Cart'
  }).first().click();

  await page.getByRole('button', {
    name: 'Checkout'
  }).click();

  await expect(
    page.getByText('Order Summary')
  ).toBeVisible();
});
```

> **Note:** This example assumes the frontend exposes the corresponding accessible labels and controls. Payment completion should be tested using a payment sandbox, not a real transaction.

### 17.8 API Testing

Use Postman/Newman to validate API endpoints.

| Service | HTTP Method | Endpoint | Expected Status |
|---|---|---|---|
| Auth | `POST` | `/api/auth/register` | `201` |
| Auth | `POST` | `/api/auth/login` | `200` |
| User | `GET` | `/api/users/` | `200` |
| Product | `GET` | `/api/products` | `200` |
| Cart | `POST` | `/api/cart/items` | `201` |
| Order | `POST` | `/api/orders` | `201` |
| Payment | `POST` | `/api/payments` | `201` |
| Inventory | `GET` | `/api/inventory/` | `200` |
| Shipping | `GET` | `/api/shipping/` | `200` |
| Review | `POST` | `/api/reviews` | `201` |
| Search | `GET` | `/api/search` | `200` |

Also test unauthorized access, invalid payloads, duplicate requests, rate limiting, and service unavailability.

### 17.9 Performance Testing

Use k6 or JMeter to simulate concurrent customers.

**Example k6 Script:**

```javascript
import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  vus: 100,
  duration: '2m',
};

export default function () {
  const response = http.get(
    'http://localhost:8080/api/products'
  );

  check(response, {
    'status is 200': (r) => r.status === 200,
    'response below 500ms': (r) => r.timings.duration < 500,
  });

  sleep(1);
}
```

**Performance Test Scenarios:**

- 100–1,000 concurrent users
- Product browsing
- Search requests
- Cart updates
- Order creation
- Payment processing
- Kafka throughput
- Database connection saturation
- Spike and soak testing

> **Note:** These are test scenarios, not guaranteed capacity figures. Define thresholds based on measured production SLOs.

### 17.10 CI/CD Testing Pipeline

```mermaid
flowchart TD
    A[Developer Push] --> B[Checkout]
    B --> C[Lint and Code Quality]
    C --> D[Unit Tests]
    D --> E[Coverage Report]
    E --> F[Integration Tests]
    F --> G[Contract Tests]
    G --> H[Security Scans]
    H --> I[Docker Build]
    I --> J[Container Scan]
    J --> K[Deploy to Test Environment]
    K --> L[API Tests]
    L --> M[E2E Tests]
    M --> N[Performance Tests]
    N --> O{All Gates Passed?}
    O -->|Yes| P[Deploy to Production]
    O -->|No| Q[Fail Pipeline]
```

#### GitHub Actions Workflow

Example `.github/workflows/test.yml`:

```yaml
name: Microservice Testing

on:
  pull_request:
    branches:
      - main
      - develop
  push:
    branches:
      - main

jobs:
  unit-tests:
    name: Unit Tests
    runs-on: ubuntu-latest

    steps:
      - uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: 22

      - name: Install dependencies
        working-directory: services/order-service
        run: npm ci

      - name: Run unit tests
        working-directory: services/order-service
        run: npm run test:unit -- --coverage

  integration-tests:
    name: Integration Tests
    runs-on: ubuntu-latest
    needs: unit-tests

    steps:
      - uses: actions/checkout@v4

      - name: Run integration tests
        working-directory: services/order-service
        run: |
          docker compose -f docker-compose.test.yml up -d
          npm ci
          npm run test:integration

      - name: Cleanup
        if: always()
        run: docker compose -f docker-compose.test.yml down -v

  e2e-tests:
    name: End-to-End Tests
    runs-on: ubuntu-latest
    needs: integration-tests

    steps:
      - uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: 22

      - name: Install dependencies
        run: npm ci

      - name: Install Playwright
        run: npx playwright install --with-deps

      - name: Run E2E tests
        run: npx playwright test
```

> **Note:** This is a starter workflow for a Node.js Order Service and Playwright test project. Adapt the commands and test environments for Python, Go, and the other services before using it as a platform-wide pipeline.

### 17.11 Test Folder Structure

Add the following structure to each microservice:

```text
order-service/
│
├── src/
│   ├── controllers/
│   ├── services/
│   ├── repositories/
│   └── models/
│
├── tests/
│   ├── unit/
│   │   ├── order.service.test.js
│   │   └── pricing.test.js
│   │
│   ├── integration/
│   │   ├── order.database.test.js
│   │   └── order.kafka.test.js
│   │
│   ├── contract/
│   │   └── order.contract.test.js
│   │
│   └── e2e/
│       └── order.workflow.spec.js
│
├── coverage/
├── jest.config.js
├── package.json
└── Dockerfile
```

At the repository root:

```text
tests/
├── e2e/
│   ├── customer-registration.spec.js
│   ├── product-search.spec.js
│   ├── shopping-cart.spec.js
│   ├── successful-purchase.spec.js
│   ├── payment-failure.spec.js
│   ├── return-refund.spec.js
│   └── storefront-ui.spec.js
│
├── performance/
│   ├── product-search.js
│   ├── checkout.js
│   └── load-test.js
│
├── security/
│   ├── api-security/
│   │   └── security-checks.sh
│   └── owasp-zap/
│       └── zap-baseline.conf
│
└── test-data/
    ├── users.json
    ├── products.json
    └── coupons.json
```

### 17.12 Quality Gates and Testing Targets

| Metric | Initial Target |
|---|---|
| Unit test line coverage | ≥80% |
| Critical business logic coverage | ≥90% |
| Integration test success | 100% |
| Critical E2E workflows | 100% passing |
| Critical security vulnerabilities | 0 |
| API availability in test | ≥99.9% |
| Checkout API latency | Define SLO |
| Failed deployment smoke tests | 0 |

> **Note:** These are proposed engineering quality gates, not measured project results.

### 17.13 Final Testing Architecture

The complete testing strategy covers all 18 microservices through:

1. **Unit Testing** – individual service logic.
2. **Integration Testing** – databases, Kafka, and external dependencies.
3. **Contract Testing** – service-to-service API compatibility.
4. **API Testing** – endpoint validation.
5. **E2E Testing** – complete customer journeys.
6. **Performance Testing** – load, stress, spike, and soak.
7. **Security Testing** – application and infrastructure security.
8. **Smoke Testing** – post-deployment verification.
9. **Regression Testing** – protection against previously fixed defects.

**Production Release Policy:** Deploy only when required unit, integration, contract, security, and critical E2E quality gates pass.

#### Multi-Level Testing Strategy

- **Per Microservice:** Unit + Integration + Contract testing on every pull request.
- **Platform Level:** E2E + API + Security testing after deployment to staging.
- **Production:** Smoke tests, synthetic monitoring, and controlled canary validation.

---

## License

This project is licensed under the MIT License.
