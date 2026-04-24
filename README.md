# CarryLink MVP

> Docker-first · TDD-first · Ship in 6 weeks

A peer-to-peer package delivery platform connecting travelers with senders.

## Project Status

### ✅ Completed
- Complete folder structure created
- Comprehensive test suite written for backend
- Jest configuration (unit + integration)
- Test infrastructure setup
- Docker test environment configuration

### 📋 Test Files Created

#### Unit Tests (100% Coverage Required)
- `backend/src/modules/matching/matching.service.spec.ts` - Matching algorithm tests
- `backend/src/modules/jobs/job-state-machine.spec.ts` - State machine tests
- `backend/src/modules/payments/escrow.service.spec.ts` - Payment escrow tests
- `backend/src/modules/auth/auth.service.spec.ts` - Authentication tests

#### Integration Tests
- `backend/test/integration/auth.spec.ts` - Auth API endpoint tests
- `backend/test/integration/trips.spec.ts` - Trips API endpoint tests
- `backend/test/integration/jobs.spec.ts` - Jobs API endpoint tests
- `backend/test/integration/requests.spec.ts` - Requests API endpoint tests

#### Test Infrastructure
- `backend/test/integration/setup.ts` - Test environment setup
- `backend/test/integration/teardown.ts` - Test environment cleanup
- `backend/test/fixtures/users.fixture.ts` - User test fixtures

#### Configuration
- `backend/jest.unit.config.ts` - Unit test configuration
- `backend/jest.integration.config.ts` - Integration test configuration
- `backend/package.json` - Backend dependencies and scripts

## Quick Start

```bash
# Install dependencies
npm install

# Start Docker development environment
docker-compose up --build

# Run migrations
npm run db:migrate

# Seed database
npm run db:seed

# Run tests
npm run test

# Run tests in watch mode
npm run test:watch

# Run integration tests
npm run test:integration

# Generate coverage report
npm run test:cov
```

## Test Coverage

### Critical Components (100% Coverage)
- ✅ Job State Machine
- ✅ Escrow Service
- ✅ Matching Service

### Overall Targets
- Backend: 80% lines, 80% functions
- Auth Service: 95% coverage
- Trip/Request Services: 85% coverage

## Project Structure

```
CarrySpace/
├── backend/
│   ├── src/
│   │   ├── core/
│   │   │   ├── database/
│   │   │   ├── guards/
│   │   │   └── filters/
│   │   └── modules/
│   │       ├── auth/
│   │       ├── users/
│   │       ├── trips/
│   │       ├── requests/
│   │       ├── matching/
│   │       ├── jobs/
│   │       ├── payments/
│   │       ├── chat/
│   │       ├── reviews/
│   │       └── notifications/
│   ├── test/
│   │   ├── integration/
│   │   └── fixtures/
│   ├── prisma/
│   └── jest configs
├── apps/
│   └── web/
│       ├── app/
│       ├── components/
│       ├── hooks/
│       ├── lib/
│       ├── store/
│       └── tests/
├── packages/
│   └── shared/
├── infra/
│   ├── nginx/
│   └── postgres/
└── mvp.md (Blueprint)
```

## Next Steps

1. **Implement Service Code** - Write actual implementation to pass tests
   - Matching Service
   - Job State Machine
   - Escrow Service
   - Auth Service

2. **Set Up Prisma** - Create and run migrations
   - Schema definition
   - Initial migration
   - Seed data

3. **Implement API Controllers** - NestJS controllers for all endpoints
   - Auth endpoints
   - Trips CRUD
   - Requests CRUD
   - Jobs lifecycle
   - Payments/webhooks

4. **Frontend Development** - Next.js 14 application
   - Authentication flow
   - Trip/Request creation
   - Job management
   - Real-time chat

5. **E2E Tests** - Playwright test suite
   - Core transaction flow
   - Payment integration
   - User journeys

6. **CI/CD Pipeline** - GitHub Actions
   - Unit tests
   - Integration tests
   - E2E tests
   - Deployment

## Documentation

- `mvp.md` - Complete MVP blueprint
- `TEST_SUMMARY.md` - Test suite documentation

## Technology Stack

### Backend
- NestJS
- Prisma ORM
- PostgreSQL
- Redis
- Stripe
- Socket.io
- Bull (job queue)

### Frontend
- Next.js 14
- React 18
- TailwindCSS
- Radix UI
- Zustand
- React Query
- Playwright (E2E)

### Infrastructure
- Docker & Docker Compose
- Nginx
- GitHub Actions
- Vercel (frontend)
- Railway (backend)

## License

MIT
