# E-Commerce Microservices Platform

A production-ready distributed E-Commerce platform built with **Node.js**, **Express**, **TypeScript**, and **PostgreSQL**. It features an API Gateway, JWT authentication, Role-Based Access Control (RBAC), distributed tracing (Correlation IDs), structured logging (Pino), and a microservices architecture.

## Architecture

```text
                        ┌─────────────────────┐
                        │    Client / Curl     │
                        │   (Postman / Tests)  │
                        └──────────┬──────────┘
                                   │
                        ┌──────────▼──────────┐
                        │    API Gateway       │
                        │    (Port 3000)       │
                        │  ┌───────────────┐   │
                        │  │  Rate Limiter  │   │
                        │  │  JWT Auth      │   │
                        │  │  RBAC          │   │
                        │  │  Correlation ID│   │
                        │  └───────────────┘   │
                        └──────────┬──────────┘
            ┌──────────────┬───────┴───────┬──────────────┐
            ▼              ▼               ▼              ▼
   ┌────────────┐  ┌────────────┐  ┌────────────┐  ┌────────────┐
   │Auth Service│  │Product Svc │  │Order Service│  │Payment Svc │
   │  (3001)    │  │  (3002)    │  │   (3003)    │  │  (3004)    │
   └─────┬──────┘  └─────┬──────┘  └─────┬──────┘  └─────┬──────┘
         ▼               ▼               ▼               ▼
   ┌──────────┐    ┌──────────┐    ┌──────────┐    ┌──────────┐
   │ Auth DB  │    │Product DB│    │ Order DB │    │Payment DB│
   │(Postgres)│    │(Postgres)│    │(Postgres)│    │(Postgres)│
   └──────────┘    └──────────┘    └──────────┘    └──────────┘
```

## Features

- **Microservices Architecture**: Five distinct services communicating via REST APIs.
- **API Gateway**: Central entry point that handles routing, authentication, and global middleware.
- **Security**:
  - JWT-based authentication (mock OAuth 2.0 flow)
  - Role-Based Access Control (RBAC: `USER` and `ADMIN`)
  - Internal Service Key (`X-Internal-Service-Key`) to secure inter-service communication
- **Distributed Tracing**: `X-Request-ID` correlation ID propagated across all services.
- **Structured Logging**: Uses `Pino` logger in all services, outputting JSON with correlation IDs.
- **Rate Limiting**: Sliding-window rate limiter at the API Gateway (20 requests/minute per IP).
- **Independent Databases**: Each service has its own dedicated PostgreSQL instance using Prisma ORM.
- **Database Seeding**: Auth database is seeded with an ADMIN and USER account on startup.
- **Containerization**: Fully dockerized environment with `docker-compose`.
- **Testing**: 58+ unit tests across all services with 70%+ code coverage.

## Setup Instructions

### Prerequisites
- Docker & Docker Compose
- Node.js 20+ (for local development outside of Docker)

### 1. Clone the repository
```bash
git clone <repository-url>
cd E-commerce
```

### 2. Configure Environment Variables
```bash
cp .env.example .env
```
Update the secrets in `.env` if desired (especially `JWT_SECRET` and `INTERNAL_SERVICE_KEY`).

### 3. Run with Docker Compose
```bash
docker-compose up --build
```
This command will:
- Start 4 PostgreSQL containers (with health checks).
- Build and start the Auth, Product, Order, and Payment services.
- Run Prisma migrations automatically when the Node containers start.
- Seed the auth database with an ADMIN user and a regular USER.
- Build and start the API Gateway.

All services will be healthy within ~2 minutes. Verify with:
```bash
docker ps
```
All containers should show `(healthy)`.

The API Gateway will be available at: `http://localhost:3000`

### 4. Seeded Users

On first startup, the auth database is automatically seeded with:

| Email                | Role    | Purpose                    |
|----------------------|---------|----------------------------|
| `admin@ecommerce.com` | `ADMIN` | Admin RBAC testing         |
| `user@ecommerce.com`  | `USER`  | Standard user flow testing |

You can obtain tokens for these users via:
```bash
# Admin token
curl -X POST http://localhost:3000/api/auth/token \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@ecommerce.com","name":"Admin User","provider":"local","providerId":"seeded-admin"}'

# Regular user token
curl -X POST http://localhost:3000/api/auth/token \
  -H "Content-Type: application/json" \
  -d '{"email":"user@ecommerce.com","name":"Regular User","provider":"local","providerId":"seeded-user"}'
```

## API Documentation

### API Gateway (Port 3000)

All external requests should go through the Gateway.

#### Authentication Flow
- **Generate Token (Mock OAuth Login)**
  - `POST /api/auth/token`
  - Body: `{ "email": "user@example.com", "name": "User", "provider": "google", "providerId": "123" }`
  - Response: `{ "accessToken": "jwt-token-string" }`

- **Validate Token** (Internal use, but exposed)
  - `POST /api/auth/validate`
  - Body: `{ "token": "jwt-string" }`
  - Response: `{ "valid": true, "claims": { "sub": "user-id", "email": "...", "role": "USER" } }`

#### Product Flow
- `GET /api/products` (Authenticated)
- `GET /api/products/:id` (Authenticated)
- `POST /api/products` (ADMIN only)
- `PUT /api/products/:id` (ADMIN only)
- `DELETE /api/products/:id` (ADMIN only)

#### Order Flow
- **Create Order**
  - `POST /api/orders` (Authenticated)
  - Body: `{ "items": [{ "productId": "uuid", "quantity": 1 }] }`
  - *Note*: The Gateway automatically injects the `userId` from the JWT token.
  - The order-service validates stock with product-service, deducts inventory, then creates the order.
- `GET /api/orders` (Authenticated - Users see their own, Admins see all)
- `GET /api/orders/:id` (Authenticated)

#### Payment Flow
- **Stripe Webhook**
  - `POST /api/payments/webhooks/stripe` (No auth required — simulates Stripe calling us)
  - Body: `{ "type": "charge.succeeded", "data": { "object": { "metadata": { "orderId": "uuid" }, "amount": 4999 } } }`
  - Automatically updates the corresponding order's status to `PAID`.

#### Admin
- `GET /api/admin/summary` (ADMIN only — returns 403 for regular users)

## Testing Instructions

Every service includes unit tests written with Jest and Supertest.

### Run tests for a specific service:
```bash
cd auth-service
npm install
npm run test
```

### Run tests with coverage (requires 70%+):
```bash
npm run test:coverage
```

### Run tests inside Docker:
```bash
docker-compose run auth-service npm run test:coverage
docker-compose run product-service npm run test:coverage
docker-compose run order-service npm run test:coverage
docker-compose run payment-service npm run test:coverage
```

### Run the E2E Integration Test:
```bash
# Start the platform first
docker-compose up -d --build

# Wait for all services to be healthy, then:
node integration-test.js
```

## Environment Variables

See `.env.example` for the full list. Key variables:

| Variable               | Description                              |
|------------------------|------------------------------------------|
| `API_GATEWAY_PORT`     | Port for the API Gateway (default: 3000) |
| `JWT_SECRET`           | Secret key for signing JWTs              |
| `INTERNAL_SERVICE_KEY` | Shared secret for inter-service auth     |
| `AUTH_DATABASE_URL`    | PostgreSQL connection for auth-service   |
| `PRODUCT_DATABASE_URL` | PostgreSQL connection for product-service|
| `ORDER_DATABASE_URL`   | PostgreSQL connection for order-service  |
| `PAYMENT_DATABASE_URL` | PostgreSQL connection for payment-service|

## Deployment Instructions

1. **Environment Setup**: In a production environment, set up managed PostgreSQL instances (e.g., AWS RDS) for each service instead of relying on containerized databases.
2. **Secrets Management**: Update `JWT_SECRET` and `INTERNAL_SERVICE_KEY` using a secret manager (AWS Secrets Manager, HashiCorp Vault).
3. **CI/CD**: Build Docker images and push them to a registry (Docker Hub, ECR).
4. **Orchestration**: Deploy using Kubernetes or ECS. The `k8s/deployment.yaml` provides a Kubernetes deployment template.
5. **Gateway Setup**: Configure an external API Gateway or Ingress controller to route traffic to the `api-gateway` container.
