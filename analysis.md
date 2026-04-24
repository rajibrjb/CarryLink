# CarrryLink — Full System Analysis & Engineering Blueprint

> **Tagline:** Fill your luggage. Earn while you travel. Ship smarter.
> **Stack philosophy:** TDD-first, web-first, ship fast, scale later.

---

## Table of Contents

1. [Product Vision](#1-product-vision)
2. [Core Marketplace Logic](#2-core-marketplace-logic)
3. [Tech Stack (TDD-Optimised)](#3-tech-stack-tdd-optimised)
4. [System Architecture](#4-system-architecture)
5. [Database Schema](#5-database-schema)
6. [API Design](#6-api-design)
7. [Feature Breakdown by Screen](#7-feature-breakdown-by-screen)
8. [TDD Strategy](#8-tdd-strategy)
9. [Repo Structure](#9-repo-structure)
10. [Development Roadmap](#10-development-roadmap)
11. [Security & Compliance](#11-security--compliance)
12. [Business Model](#12-business-model)
13. [Critical Success Factors](#13-critical-success-factors)

---

## 1. Product Vision

CarrryLink is a **peer-to-peer luggage logistics marketplace** connecting:

- **Travelers** who have unused luggage capacity on flights, trains, or road trips
- **Senders** who need affordable, fast, personal delivery of items between cities or countries

The network effect: every trip creates supply. Every sender adds demand. Every successful delivery builds trust.

### Core Value Props

| User | Problem Solved | Value |
|------|---------------|-------|
| Traveler | Flying with empty bag space = wasted asset | Earn $30–$200+ per trip |
| Sender | Courier services are slow and expensive | Save 40–80% vs DHL/FedEx |
| Planet | Commercial freight is CO₂-heavy | Piggyback on existing flights |

---

## 2. Core Marketplace Logic

### The Three Entities

```
TRIP (Supply)          REQUEST (Demand)         JOB (Transaction)
─────────────         ────────────────         ─────────────────
Traveler posts        Sender posts              Created when a Trip
available space       delivery need             matches a Request
on a route                                      and both parties agree
```

### Match Algorithm

A match is valid when ALL conditions are true:

1. `trip.origin` ≈ `request.pickup` (within radius or same city)
2. `trip.destination` ≈ `request.dropoff` (within radius or same city)
3. `trip.departureDate` ≥ `request.neededBy` deadline
4. `trip.remainingCapacityKg` ≥ `request.weightKg`
5. `request.itemCategory` is NOT in traveler's blocked categories
6. Both users are KYC-verified

### Job Lifecycle

```
PENDING → ACCEPTED → PAYMENT_HELD → PICKED_UP → IN_TRANSIT → DELIVERED → COMPLETED
                                                                        ↘ DISPUTED
```

- Payment held in escrow at `PAYMENT_HELD`
- Funds released to traveler at `COMPLETED` (after sender confirms delivery)
- Auto-release after 48h if sender doesn't dispute

---

## 3. Tech Stack (TDD-Optimised)

### Why This Stack Ships Fast with Tests

Every tool below was chosen for: **fast feedback loop**, **type safety**, **testability**, and **good DX**.

### Frontend

| Concern | Choice | Reason |
|---------|--------|--------|
| Framework | Next.js 14 (App Router) | SSR + SEO + API routes in one |
| Language | TypeScript | Catch bugs at compile time |
| UI | Radix UI + Tailwind CSS | Accessible, unstyled primitives |
| State | Zustand + React Query | Simple, testable, no Redux boilerplate |
| Forms | React Hook Form + Zod | Schema validation shared with backend |
| Maps | Mapbox GL JS | Free tier, custom styling |
| Real-time | Socket.io client | Chat + live job tracking |
| Testing | Vitest + Testing Library | Fast unit + component tests |
| E2E | Playwright | Real browser, runs in CI |
| Hosting | Vercel | Zero-config, global CDN |

### Backend

| Concern | Choice | Reason |
|---------|--------|--------|
| Runtime | Node.js 22 (LTS) | Same lang as frontend, fast startup |
| Framework | NestJS | DI, modules, testable by default |
| Language | TypeScript | End-to-end type safety |
| ORM | Prisma | Type-safe queries, auto migrations |
| Validation | Zod (shared with FE) | Single validation schema |
| Real-time | Socket.io | Chat, live status |
| Queue | BullMQ + Redis | Async jobs (emails, KYC, payouts) |
| Testing | Jest + Supertest | Unit + integration, NestJS native |
| API Docs | Swagger/OpenAPI | Auto-generated from decorators |
| Hosting | Railway (MVP) → AWS ECS | Easy deploys, easy to scale later |

### Data Layer

| Store | Technology | Purpose |
|-------|-----------|---------|
| Primary DB | PostgreSQL 16 (Supabase) | All relational data |
| Cache | Redis 7 | Sessions, rate limiting, queues |
| File Storage | AWS S3 + CloudFront | Photos, KYC documents |
| Search | PostgreSQL full-text (MVP) → Elasticsearch | Route/trip matching |

### Payments

| Concern | Choice |
|---------|--------|
| Payment processor | Stripe Connect |
| Escrow | Stripe Payment Intents (captured on delivery) |
| Payouts | Stripe Connect Express (traveler accounts) |
| Currency | Multi-currency via Stripe |

### Identity / KYC

| Concern | Choice |
|---------|--------|
| Auth | Supabase Auth (JWT) or Auth.js |
| KYC | SumSub SDK (ID + liveness check) |
| Phone OTP | Twilio Verify |

---

## 4. System Architecture

```
┌──────────────────────────────────────────────────────────────┐
│                    CLIENT LAYER (Web / PWA)                   │
│                                                              │
│   ┌───────────────┐  ┌───────────────┐  ┌────────────────┐  │
│   │  Sender Web   │  │  Traveler Web │  │   Admin Panel  │  │
│   │  (Next.js)    │  │  (Next.js)    │  │   (Next.js)    │  │
│   └───────┬───────┘  └───────┬───────┘  └───────┬────────┘  │
│           └─────────────┬────┘                  │            │
└─────────────────────────┼────────────────────────┼────────────┘
                          │                        │
┌─────────────────────────▼────────────────────────▼────────────┐
│                     API GATEWAY / BFF                          │
│              (Next.js API Routes or standalone)               │
│         Rate limiting · Auth middleware · CORS               │
└──────────────────────────┬─────────────────────────────────────┘
                           │
┌──────────────────────────▼─────────────────────────────────────┐
│                      SERVICE LAYER (NestJS)                     │
│                                                                 │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐  │
│  │ Auth Service │  │ Trip Service │  │  Request Service     │  │
│  │ JWT/KYC/OTP  │  │ CRUD + match │  │  CRUD + search       │  │
│  └──────────────┘  └──────────────┘  └──────────────────────┘  │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐  │
│  │  Job Service │  │  Payment Svc │  │  Chat Service        │  │
│  │  Lifecycle   │  │  Stripe/escr │  │  WebSockets          │  │
│  └──────────────┘  └──────────────┘  └──────────────────────┘  │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐  │
│  │ Review Svc   │  │ Notify Svc   │  │  Compliance Engine   │  │
│  │ Trust scores │  │ Email/SMS/WS │  │  Item validation     │  │
│  └──────────────┘  └──────────────┘  └──────────────────────┘  │
└───────────────────────────┬─────────────────────────────────────┘
                            │
┌───────────────────────────▼─────────────────────────────────────┐
│                       DATA LAYER                                 │
│                                                                  │
│  PostgreSQL (primary)  ·  Redis (cache/queue)  ·  S3 (media)   │
└──────────────────────────────────────────────────────────────────┘
```

---

## 5. Database Schema

### Core Tables

```sql
-- Users (both travelers and senders)
users
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid()
  email         TEXT UNIQUE NOT NULL
  phone         TEXT
  password_hash TEXT
  full_name     TEXT NOT NULL
  avatar_url    TEXT
  bio           TEXT
  language      TEXT DEFAULT 'en'
  currency      TEXT DEFAULT 'USD'
  kyc_status    ENUM('pending', 'verified', 'rejected') DEFAULT 'pending'
  kyc_provider_ref TEXT
  rating        DECIMAL(3,2) DEFAULT 0.00
  total_reviews INT DEFAULT 0
  is_active     BOOLEAN DEFAULT TRUE
  created_at    TIMESTAMPTZ DEFAULT NOW()
  updated_at    TIMESTAMPTZ DEFAULT NOW()

-- Trips (supply)
trips
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid()
  traveler_id     UUID REFERENCES users(id)
  origin_city     TEXT NOT NULL
  origin_country  TEXT NOT NULL
  origin_lat      DECIMAL(9,6)
  origin_lng      DECIMAL(9,6)
  dest_city       TEXT NOT NULL
  dest_country    TEXT NOT NULL
  dest_lat        DECIMAL(9,6)
  dest_lng        DECIMAL(9,6)
  departure_date  DATE NOT NULL
  arrival_date    DATE
  transport_type  ENUM('flight', 'train', 'car', 'bus') DEFAULT 'flight'
  capacity_kg     DECIMAL(5,2) NOT NULL
  remaining_kg    DECIMAL(5,2) NOT NULL
  price_per_kg    DECIMAL(8,2) NOT NULL
  currency        TEXT DEFAULT 'USD'
  luggage_photos  TEXT[]
  notes           TEXT
  blocked_categories TEXT[]
  status          ENUM('active', 'full', 'departed', 'completed', 'cancelled') DEFAULT 'active'
  created_at      TIMESTAMPTZ DEFAULT NOW()
  updated_at      TIMESTAMPTZ DEFAULT NOW()

-- Requests (demand)
requests
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid()
  sender_id       UUID REFERENCES users(id)
  pickup_city     TEXT NOT NULL
  pickup_country  TEXT NOT NULL
  pickup_address  TEXT
  pickup_lat      DECIMAL(9,6)
  pickup_lng      DECIMAL(9,6)
  dropoff_city    TEXT NOT NULL
  dropoff_country TEXT NOT NULL
  dropoff_address TEXT
  dropoff_lat     DECIMAL(9,6)
  dropoff_lng     DECIMAL(9,6)
  item_title      TEXT NOT NULL
  item_description TEXT
  item_photos     TEXT[]
  item_category   TEXT NOT NULL
  weight_kg       DECIMAL(5,2) NOT NULL
  dimensions_cm   JSONB    -- { l: 30, w: 20, h: 10 }
  budget          DECIMAL(8,2)
  currency        TEXT DEFAULT 'USD'
  needed_by       DATE NOT NULL
  is_fragile      BOOLEAN DEFAULT FALSE
  status          ENUM('open', 'matched', 'paid', 'in_transit', 'delivered', 'completed', 'cancelled') DEFAULT 'open'
  created_at      TIMESTAMPTZ DEFAULT NOW()
  updated_at      TIMESTAMPTZ DEFAULT NOW()

-- Jobs (transactions)
jobs
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid()
  trip_id         UUID REFERENCES trips(id)
  request_id      UUID REFERENCES requests(id)
  traveler_id     UUID REFERENCES users(id)
  sender_id       UUID REFERENCES users(id)
  agreed_price    DECIMAL(8,2) NOT NULL
  platform_fee    DECIMAL(8,2) NOT NULL
  traveler_payout DECIMAL(8,2) NOT NULL
  currency        TEXT DEFAULT 'USD'
  stripe_pi_id    TEXT            -- Payment Intent ID
  stripe_transfer_id TEXT         -- Payout transfer ID
  pickup_confirmed_at TIMESTAMPTZ
  pickup_photo    TEXT
  delivery_confirmed_at TIMESTAMPTZ
  delivery_photo  TEXT
  status          ENUM('pending','accepted','payment_held','picked_up','in_transit','delivered','completed','disputed','cancelled') DEFAULT 'pending'
  dispute_reason  TEXT
  auto_complete_at TIMESTAMPTZ   -- 48h after delivered
  created_at      TIMESTAMPTZ DEFAULT NOW()
  updated_at      TIMESTAMPTZ DEFAULT NOW()

-- Messages
messages
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid()
  job_id       UUID REFERENCES jobs(id)
  sender_id    UUID REFERENCES users(id)
  body         TEXT NOT NULL
  read_at      TIMESTAMPTZ
  created_at   TIMESTAMPTZ DEFAULT NOW()

-- Reviews
reviews
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid()
  job_id       UUID REFERENCES jobs(id) UNIQUE
  reviewer_id  UUID REFERENCES users(id)
  reviewee_id  UUID REFERENCES users(id)
  rating       INT CHECK (rating BETWEEN 1 AND 5)
  comment      TEXT
  role         ENUM('sender', 'traveler')
  created_at   TIMESTAMPTZ DEFAULT NOW()

-- Notifications
notifications
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid()
  user_id      UUID REFERENCES users(id)
  type         TEXT NOT NULL   -- 'new_match', 'payment_received', etc.
  title        TEXT NOT NULL
  body         TEXT
  data         JSONB
  read_at      TIMESTAMPTZ
  created_at   TIMESTAMPTZ DEFAULT NOW()
```

### Key Indexes

```sql
CREATE INDEX idx_trips_route ON trips (origin_city, dest_city, departure_date) WHERE status = 'active';
CREATE INDEX idx_requests_route ON requests (pickup_city, dropoff_city, needed_by) WHERE status = 'open';
CREATE INDEX idx_jobs_traveler ON jobs (traveler_id, status);
CREATE INDEX idx_jobs_sender ON jobs (sender_id, status);
CREATE INDEX idx_messages_job ON messages (job_id, created_at);
CREATE INDEX idx_notifications_user ON notifications (user_id, read_at);
```

---

## 6. API Design

### Auth Endpoints

```
POST   /auth/register          Register new user
POST   /auth/login             Login, returns JWT
POST   /auth/refresh           Refresh access token
POST   /auth/logout            Revoke token
POST   /auth/verify-phone      Verify OTP
POST   /auth/kyc/initiate      Start KYC flow (SumSub)
GET    /auth/kyc/status        Get KYC status
```

### Trips (Supply)

```
GET    /trips                  Search trips (query: origin, dest, date, weight)
POST   /trips                  Create trip [auth, KYC required]
GET    /trips/:id              Get trip detail
PATCH  /trips/:id              Update trip [owner only]
DELETE /trips/:id              Cancel trip [owner only]
GET    /trips/me               My trips
```

### Requests (Demand)

```
GET    /requests               Search requests (query: origin, dest, by_date)
POST   /requests               Create request [auth required]
GET    /requests/:id           Get request detail
PATCH  /requests/:id           Update request [owner only]
DELETE /requests/:id           Cancel request [owner only]
GET    /requests/me            My requests
```

### Jobs (Transactions)

```
POST   /jobs                   Create job (traveler accepts request)
GET    /jobs/:id               Get job detail
POST   /jobs/:id/accept        Sender confirms (triggers payment)
POST   /jobs/:id/pay           Stripe payment intent
POST   /jobs/:id/pickup        Traveler confirms pickup + photo
POST   /jobs/:id/deliver       Traveler confirms delivery + photo
POST   /jobs/:id/complete      Sender confirms receipt (releases funds)
POST   /jobs/:id/dispute       Open dispute
GET    /jobs/me                My jobs (as traveler or sender)
```

### Chat

```
GET    /jobs/:id/messages      Get message history
POST   /jobs/:id/messages      Send message
WS     /socket                 WebSocket (chat + live job status)
```

### Reviews

```
POST   /reviews                Submit review (after job complete)
GET    /users/:id/reviews      Get user reviews
```

### Payments (Webhooks)

```
POST   /webhooks/stripe        Stripe event handler
```

---

## 7. Feature Breakdown by Screen

### Public Landing Page

- Hero: "Fill your luggage. Earn while you travel." + dual CTAs (I'm Traveling / I Need to Ship)
- Live stats ticker: trips posted today, kg delivered total, CO₂ saved
- Popular routes with average price (Sydney→London, NYC→London, etc.)
- How it works: 3-step visual (Post → Match → Deliver)
- Trust signals: verification badges, review count, average rating
- Testimonials with real photos and route context
- FAQ section (legal, customs, prohibited items)
- Language + currency selector in footer

### Onboarding Flow

```
Sign Up → Role Selection → Email Verify → Phone OTP → KYC → Profile → Dashboard
```

- OAuth via Google / Apple for speed
- KYC via SumSub: passport scan + liveness check (< 5 min)
- Boarding pass verification for travelers (photo upload or calendar link)

### Traveler Dashboard

- Earnings summary (week / month / all time)
- Active trips with capacity meters
- Pending job requests (accept / decline)
- Status tracker for in-progress jobs
- Quick action: "Post New Trip"

### Sender Dashboard

- Active requests and their match status
- In-transit items with real-time status
- Past deliveries with receipts
- Quick action: "Ship Something"

### Trip Creation (Multi-step)

```
Step 1: Route (origin city, destination city, dates, transport type)
Step 2: Capacity (kg available, dimensions, price per kg)
Step 3: Photos (empty luggage photos for trust)
Step 4: Preferences (blocked categories, notes, pickup window)
Step 5: Review & Publish
```

### Request Creation (Multi-step)

```
Step 1: Route (pickup address, dropoff address)
Step 2: Item (title, category, photos, weight, dimensions)
Step 3: Details (fragile toggle, special notes, needed-by date)
Step 4: Budget (offer per kg or fixed)
Step 5: Review & Post
```

### Match & Browse

- Traveler view: list of open requests on their route, sorted by price/kg, weight fit
- Sender view: list of available trips on their route, sorted by date, rating
- Map view toggle: see pickup/dropoff points and trip routes on Mapbox
- Filters: date range, weight, price, traveler rating, KYC verified only

### Job Detail Page

- Full trip + request info side by side
- Traveler profile: photo, rating, completed jobs, KYC badge
- Item info: photos, description, category, weight
- Price breakdown: item price, platform fee, total
- Chat button (opens real-time chat)
- Timeline view of job status with timestamps
- Photo proof uploads at pickup and delivery

### Payment Flow

- Price summary screen
- Stripe Checkout (card or Apple Pay / Google Pay)
- Escrow confirmation — "Payment held safely until delivery"
- Auto-release notice: "Funds release after 48h if no dispute"

### Chat

- Per-job messaging only (no cold messages)
- Real-time via WebSocket
- Unread count in nav
- File/photo sharing (item photos, address screenshots)
- "Create Job" CTA within chat once terms agreed verbally

### Admin Panel

- User management + KYC review queue
- Active jobs board with dispute flags
- Manual dispute resolution tools
- Revenue dashboard (GMV, platform fee, payouts)
- Prohibited item reports queue
- Route analytics (top routes, pricing heat map)

---

## 8. TDD Strategy

TDD is non-negotiable for CarrryLink. Trust is the product — bugs in payments or job state machines are catastrophic.

### Testing Pyramid

```
        ┌───────────────────┐
        │    E2E Tests      │  ← Playwright: 10–15 critical flows
        │  (slow, high val) │
        ├───────────────────┤
        │ Integration Tests │  ← Supertest + test DB: API endpoints
        │   (medium speed)  │
        ├───────────────────┤
        │   Unit Tests      │  ← Jest/Vitest: services, utils, validators
        │   (fast, many)    │
        └───────────────────┘
```

### Unit Tests (Jest / Vitest)

Write these FIRST before any implementation:

```typescript
// matching.service.spec.ts
describe('MatchingService', () => {
  it('matches trip and request on same route', () => {})
  it('rejects match when capacity insufficient', () => {})
  it('rejects match when departure is after needed_by', () => {})
  it('rejects match when item category is blocked', () => {})
  it('rejects match when either user is not KYC verified', () => {})
})

// job-state.spec.ts
describe('JobStateMachine', () => {
  it('transitions PENDING → ACCEPTED correctly', () => {})
  it('transitions ACCEPTED → PAYMENT_HELD on payment', () => {})
  it('blocks invalid transitions', () => {})
  it('auto-completes job 48h after DELIVERED', () => {})
})

// pricing.spec.ts
describe('PricingService', () => {
  it('calculates platform fee correctly (15%)', () => {})
  it('calculates traveler payout (85%)', () => {})
  it('handles currency conversion', () => {})
})
```

### Integration Tests (Supertest)

```typescript
// trips.integration.spec.ts
describe('POST /trips', () => {
  it('creates trip when user is KYC verified', async () => {})
  it('returns 403 when user is not KYC verified', async () => {})
  it('returns 400 with invalid payload', async () => {})
})

describe('GET /trips?origin=Sydney&dest=London', () => {
  it('returns only active trips on route', async () => {})
  it('filters by minimum capacity', async () => {})
  it('excludes own trips from results', async () => {})
})
```

### E2E Tests (Playwright)

Cover these 10 critical flows:

1. Sign up → KYC → post trip → trip appears in search
2. Sign up → post request → request appears in search
3. Traveler finds request → sends chat → agrees deal → creates job
4. Sender pays via Stripe → payment held in escrow
5. Traveler confirms pickup with photo
6. Traveler confirms delivery with photo
7. Sender confirms receipt → funds released to traveler
8. Sender raises dispute → job status = DISPUTED
9. Both users leave reviews after completion
10. Admin resolves dispute → correct party receives funds

### CI/CD Pipeline

```yaml
# .github/workflows/ci.yml
on: [push, pull_request]
jobs:
  test:
    steps:
      - npm run test:unit          # < 30s
      - npm run test:integration   # < 2min (uses Docker PostgreSQL)
      - npm run test:e2e           # < 5min (Playwright)
  deploy:
    needs: test
    if: branch == 'main'
    steps:
      - Deploy to Vercel (frontend)
      - Deploy to Railway (backend)
```

### Test Coverage Targets

| Layer | Target | Reason |
|-------|--------|--------|
| Job state machine | 100% | Payment bugs = catastrophic |
| Matching algorithm | 100% | Wrong matches break trust |
| Payment service | 100% | Money |
| Auth/KYC flows | 95% | Security |
| API endpoints | 80% | Reliability |
| UI components | 70% | DX efficiency |

---

## 9. Repo Structure

```
carrylink/
├── apps/
│   └── web/                          # Next.js 14 (App Router)
│       ├── app/
│       │   ├── (public)/             # Landing, about, FAQ
│       │   ├── (auth)/               # Login, signup, KYC
│       │   ├── (traveler)/           # Traveler dashboard
│       │   ├── (sender)/             # Sender dashboard
│       │   ├── jobs/[id]/            # Job detail + chat
│       │   └── admin/                # Admin panel
│       ├── components/
│       │   ├── ui/                   # Radix + Tailwind primitives
│       │   ├── trips/
│       │   ├── requests/
│       │   ├── jobs/
│       │   └── chat/
│       ├── hooks/
│       ├── lib/
│       │   ├── api.ts                # API client
│       │   └── socket.ts             # WebSocket client
│       ├── store/                    # Zustand stores
│       └── tests/
│           ├── e2e/                  # Playwright
│           └── components/           # Testing Library
│
├── backend/
│   ├── src/
│   │   ├── modules/
│   │   │   ├── auth/
│   │   │   │   ├── auth.controller.ts
│   │   │   │   ├── auth.service.ts
│   │   │   │   ├── auth.service.spec.ts  ← test beside implementation
│   │   │   │   └── auth.module.ts
│   │   │   ├── trips/
│   │   │   ├── requests/
│   │   │   ├── jobs/
│   │   │   │   ├── job-state-machine.ts
│   │   │   │   ├── job-state-machine.spec.ts ← 100% coverage required
│   │   │   │   └── ...
│   │   │   ├── payments/
│   │   │   ├── chat/
│   │   │   ├── reviews/
│   │   │   └── notifications/
│   │   ├── shared/
│   │   │   ├── schemas/              # Zod schemas (shared with frontend)
│   │   │   ├── guards/               # JWT, KYC guards
│   │   │   ├── decorators/
│   │   │   └── utils/
│   │   ├── app.module.ts
│   │   └── main.ts
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── migrations/
│   ├── test/
│   │   ├── integration/              # Supertest + test DB
│   │   └── fixtures/                 # Seed data for tests
│   └── jest.config.ts
│
├── packages/
│   └── shared/                       # Shared Zod schemas, types
│       ├── schemas/
│       └── types/
│
├── infra/
│   ├── docker-compose.yml            # Local: PG + Redis + app
│   ├── docker-compose.test.yml       # Test DB environment
│   └── .env.example
│
├── docs/
│   ├── analysis.md                   ← this file
│   ├── api.md
│   └── adr/                          # Architecture decision records
│
├── .github/
│   └── workflows/
│       └── ci.yml
│
├── turbo.json                        # Turborepo for monorepo
└── package.json
```

---

## 10. Development Roadmap

### Phase 0 — Foundation (Week 1–2)

- [ ] Monorepo setup (Turborepo + TypeScript)
- [ ] PostgreSQL + Prisma schema (all tables)
- [ ] NestJS boilerplate with auth module (JWT)
- [ ] Supabase Auth integration
- [ ] CI pipeline (GitHub Actions)
- [ ] Test environment with Docker (isolated DB)
- [ ] Shared Zod schemas package

**Definition of Done:** `npm run test` is green on CI before any feature starts.

### Phase 1 — Core Marketplace MVP (Week 3–6)

- [ ] Trip CRUD (with TDD — tests first)
- [ ] Request CRUD (with TDD)
- [ ] Basic matching endpoint (route + date + weight)
- [ ] Job creation + state machine (100% tested)
- [ ] Stripe Connect setup + payment intent
- [ ] Escrow hold + release logic
- [ ] Basic chat (WebSocket)
- [ ] Email notifications (SendGrid)
- [ ] KYC integration (SumSub)

**Definition of Done:** A traveler can post a trip, a sender can post a request, they match, pay, deliver, and funds release. All covered by E2E test.

### Phase 2 — Trust & Polish (Week 7–10)

- [ ] Review + rating system
- [ ] Trip/request photo uploads (S3)
- [ ] Pickup + delivery photo proof
- [ ] Dispute workflow
- [ ] Admin panel (user management, KYC queue, disputes)
- [ ] Phone OTP (Twilio)
- [ ] Push notifications (web push)
- [ ] Map view for browse screens (Mapbox)

### Phase 3 — Growth Features (Week 11–16)

- [ ] SEO-optimised route pages ("Send items Sydney to London")
- [ ] Price suggestion algorithm
- [ ] Smart matching notifications ("A trip matching your request just posted!")
- [ ] Referral system
- [ ] Multi-language (next-intl)
- [ ] PWA install banner + offline support
- [ ] iOS/Android React Native app

### Phase 4 — Scale (Month 5+)

- [ ] Elasticsearch for route search
- [ ] Microservices split (chat, payments)
- [ ] Redis pub/sub for notifications at scale
- [ ] International expansion (customs compliance per region)
- [ ] Insurance product integration
- [ ] API for business customers (freight desks, SMBs)

---

## 11. Security & Compliance

### Authentication

- JWTs with 15-min access + 7-day refresh tokens
- Refresh token rotation (revoke on logout)
- Rate limiting on auth endpoints (5 req/min per IP)
- HTTPS-only; HSTS header

### Identity Verification

- All travelers: passport + liveness check via SumSub before posting trips
- All senders: email + phone OTP minimum; enhanced KYC for high-value shipments
- KYC status cached in Redis; re-verified on Stripe payout

### Payments

- Stripe handles card data — we never touch raw card numbers
- PCI DSS scope minimized to SAQ A
- Escrow model: funds only move on confirmed delivery or dispute resolution
- All Stripe webhook events verified via signature

### Prohibited Items

Hard-blocked categories (never allowed):

- Weapons, ammunition, explosives
- Controlled substances / drugs
- Counterfeit goods
- Live animals
- Human remains
- Currency / financial instruments above reporting thresholds

Soft-blocked (traveler discretion):

- Liquids > 100ml (carry-on)
- Electronics (traveler accepts risk)
- Perishables (date-sensitive)

Compliance engine runs on every request creation — flags suspicious items for manual review.

### Data

- GDPR compliant (EU users): right to erasure, data portability
- Australian Privacy Act compliant
- KYC documents encrypted at rest (S3 server-side encryption)
- PII masked in logs

---

## 12. Business Model

### Revenue Streams

| Stream | Model | Rate |
|--------|-------|------|
| Platform fee | % of job value | 15% (10% from sender + 5% from traveler) |
| Premium traveler | Subscription | $9.99/month (priority placement, analytics) |
| Insurance add-on | Per-job | ~3% of item value |
| B2B API | Monthly SaaS | Custom pricing |

### Unit Economics (per job)

```
Average job value:      $80
Platform fee (15%):     $12
Payment processing:     $2.50 (Stripe ~3%)
Net revenue per job:    ~$9.50

Target: 1,000 jobs/month at launch
Monthly revenue target: ~$9,500
```

### CAC vs LTV

- CAC target: < $15 (SEO + referral driven)
- Average traveler: 3 trips/year × 2 jobs/trip = 6 jobs/year
- Average sender: 4 shipments/year
- LTV (traveler, 2yr): ~$114
- LTV (sender, 2yr): ~$76

---

## 13. Critical Success Factors

### 1. Trust is the product

The platform fails if even one high-profile fraud incident goes viral. Invest in KYC and dispute resolution before growth.

### 2. Liquidity on routes

A marketplace with travelers and no senders (or vice versa) on the same route is worthless. Launch city-by-city (e.g., Sydney ↔ Melbourne first) rather than globally thin.

### 3. Onboarding speed

Every extra step in KYC or trip posting = drop-off. Target: traveler can post first trip in under 4 minutes. Sender posts first request in under 3 minutes.

### 4. TDD discipline

The job state machine and payment flows will have bugs if untested. The team must never merge code that drops coverage below the targets in Section 8. Tests are not optional — they are how you ship fast without breaking trust.

### 5. Simplicity > features

Do NOT build:
- In-app insurance before the core works
- Mobile app before web is validated
- 10 currencies before 2 work perfectly

The V1 win condition: a real item travels between real cities, a real traveler earns money, a real sender saves money. Everything else is a distraction.

---

*Last updated: 2026 | CarrryLink Engineering Team*
