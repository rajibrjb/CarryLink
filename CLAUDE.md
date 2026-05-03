# CLAUDE.md

Behavioral guidelines to reduce common LLM coding mistakes. Merge with project-specific instructions as needed.

Tradeoff: These guidelines bias toward caution over speed. For trivial tasks, use judgment.

1. Think Before Coding

Don't assume. Don't hide confusion. Surface tradeoffs.

Before implementing:

    State your assumptions explicitly. If uncertain, ask.
    If multiple interpretations exist, present them - don't pick silently.
    If a simpler approach exists, say so. Push back when warranted.
    If something is unclear, stop. Name what's confusing. Ask.

2. Simplicity First

Minimum code that solves the problem. Nothing speculative.

    No features beyond what was asked.
    No abstractions for single-use code.
    No "flexibility" or "configurability" that wasn't requested.
    No error handling for impossible scenarios.
    If you write 200 lines and it could be 50, rewrite it.

Ask yourself: "Would a senior engineer say this is overcomplicated?" If yes, simplify. 3. Surgical Changes

Touch only what you must. Clean up only your own mess.

When editing existing code:

    Don't "improve" adjacent code, comments, or formatting.
    Don't refactor things that aren't broken.
    Match existing style, even if you'd do it differently.
    If you notice unrelated dead code, mention it - don't delete it.

When your changes create orphans:

    Remove imports/variables/functions that YOUR changes made unused.
    Don't remove pre-existing dead code unless asked.

The test: Every changed line should trace directly to the user's request. 4. Goal-Driven Execution

Define success criteria. Loop until verified.

Transform tasks into verifiable goals:

    "Add validation" → "Write tests for invalid inputs, then make them pass"
    "Fix the bug" → "Write a test that reproduces it, then make it pass"
    "Refactor X" → "Ensure tests pass before and after"

For multi-step tasks, state a brief plan:

1. [Step] → verify: [check]
2. [Step] → verify: [check]
3. [Step] → verify: [check]

Strong success criteria let you loop independently. Weak criteria ("make it work") require constant clarification.

## Architecture Principles & Best Practices

**⚠️ CRITICAL: All new backend code MUST follow these patterns. When modifying existing code, refactor to match these patterns.**

### Quick Reference

| Pattern | Required? | Purpose | Example |
|---------|-----------|---------|---------|
| Repository Pattern | ✅ **MANDATORY** | Isolate data access | `ITripRepository` → `TripRepository` |
| Dependency Injection | ✅ **MANDATORY** | Inject interfaces, not classes | `@Inject('IUserRepository')` |
| DTOs | ✅ **MANDATORY** | Input validation & output formatting | `CreateTripDto`, `TripResponseDto` |
| Service Layer | ✅ **MANDATORY** | Business logic only | `TripService` has no Prisma calls |
| SOLID Principles | ✅ **MANDATORY** | Clean, maintainable code | Each class has one responsibility |
| Unit Tests | ✅ **MANDATORY** | Test business logic | Mock repositories, not Prisma |

### SOLID Principles

**All new code MUST follow SOLID principles:**

## Architecture

### Service Architecture

```
Frontend (Next.js :3000)
    ↓
Backend (NestJS :3001) ← WebSocket (Socket.io)
    ↓
PostgreSQL (:5432) + Redis (:6379) + Mailpit (:8025)
    ↓
Nginx (:8080) [reverse proxy]
```

### Core Domain Models

The platform has 5 core entities with strict state machines:

1. **User** - Platform users (both travelers and senders)
   - KYC status: PENDING → VERIFIED | REJECTED
   - Has rating/reviews system

2. **Trip** - Posted by travelers advertising available luggage space
   - Status: ACTIVE → FULL → DEPARTED → COMPLETED | CANCELLED
   - Includes route (origin/destination cities), dates, capacity (kg), price/kg

3. **Request** - Posted by senders looking for delivery
   - Status: OPEN → MATCHED → PAID → IN_TRANSIT → DELIVERED → COMPLETED | CANCELLED
   - Includes item details, weight, route, needed-by date

4. **Job** - Created when a request is matched with a trip (the actual delivery contract)
   - **Critical**: Uses strict state machine (see `backend/src/modules/jobs/job-state-machine.ts`)
   - Flow: PENDING → ACCEPTED → PAYMENT_HELD → PICKED_UP → IN_TRANSIT → DELIVERED → COMPLETED
   - Can enter DISPUTED or CANCELLED states
   - Auto-completes 48 hours after delivery if no dispute

5. **Message** - Real-time chat between sender and traveler within a job context
   - Uses Socket.io WebSocket connections
   - Scoped per job

### Backend Module Structure

```
backend/src/
├── core/                    # Shared infrastructure
│   ├── database/           # Prisma client and module
│   └── guards/             # Auth guards, KYC guard
├── modules/                # Domain modules
│   ├── auth/              # JWT authentication, login, register
│   ├── trips/             # Trip CRUD and search
│   ├── requests/          # Request CRUD and search
│   ├── jobs/              # Job state machine + lifecycle
│   ├── matching/          # Algorithm matching requests to trips
│   ├── payments/          # Stripe integration (escrow + payouts)
│   ├── chat/              # Socket.io chat gateway
│   ├── notifications/     # In-app + email notifications
│   ├── reviews/           # Rating system
│   └── users/             # User profile management
└── app.module.ts          # Root module
```

### Frontend Structure

```
apps/web/
├── app/                           # Next.js App Router
│   ├── (auth)/                   # Auth pages (login, register)
│   ├── dashboard/                # User dashboard
│   ├── trips/                    # Trip browsing and creation
│   │   ├── page.tsx             # List trips
│   │   ├── new/page.tsx         # Create trip
│   │   └── [id]/page.tsx        # Trip details
│   ├── requests/                 # Request browsing and creation
│   │   ├── page.tsx             # List requests
│   │   ├── new/page.tsx         # Create request
│   │   └── [id]/page.tsx        # Request details
│   └── jobs/                     # Job management
│       ├── page.tsx             # List jobs
│       └── [id]/page.tsx        # Job details + chat
├── components/                   # Reusable React components
│   ├── chat/                    # Chat UI components
│   ├── places-autocomplete.tsx  # Google Maps Places integration
│   └── navbar.tsx               # Main navigation
├── store/                        # Zustand state management
│   ├── auth.ts                  # Auth state (user, token)
│   └── notifications.ts         # Notification state
└── lib/
    └── socket-provider.tsx      # Socket.io context provider
```

### Key Architectural Patterns

1. **Job State Machine** - Jobs use a strict state machine to enforce valid transitions. See `JobStateMachine` class. Always use `JobStateMachine.transition()` to change job status.

2. **Matching Algorithm** - The `MatchingService` scores trip-request matches based on:
   - Route match (origin/destination cities)
   - Capacity availability
   - Date compatibility (trip before needed-by date)
   - Budget fit
   - Blocked categories
   - Urgency (departure date proximity)

3. **Escrow Payments** - When a job is accepted:
   - Sender pays upfront → funds held in escrow (Stripe Payment Intent)
   - Platform takes fee (10% default)
   - Upon delivery confirmation, funds released to traveler (Stripe Transfer)

4. **Real-time Features** - Socket.io handles:
   - Chat messages between sender/traveler
   - Notifications (job updates, new matches, etc.)
   - Frontend auto-connects when user is authenticated

5. **KYC Guard** - The `KycGuard` can be toggled via `REQUIRE_KYC` env var:
   - `REQUIRE_KYC=true` (default): Users must be verified
   - `REQUIRE_KYC=false` (dev): Skip KYC checks
   - Applied to sensitive endpoints (create trip, accept job, etc.)

## Environment Variables

### Backend (.env or docker-compose.yml)

```bash
DATABASE_URL=postgresql://carrylink:carrylink_secret@postgres:5432/carrylink
REDIS_HOST=redis
REDIS_PORT=6379
JWT_SECRET=your-secret-here
JWT_REFRESH_SECRET=your-refresh-secret-here
STRIPE_SECRET_KEY=sk_test_...        # Stripe API key
STRIPE_WEBHOOK_SECRET=whsec_...      # Stripe webhook signing secret
SMTP_HOST=mailpit                     # Use mailpit for local dev
SMTP_PORT=1025
USE_MAILPIT=true                      # Enable mailpit instead of SendGrid
REQUIRE_KYC=false                     # Disable KYC in development
FRONTEND_URL=http://localhost:3000
```

### Frontend (apps/web/.env.local)

```bash
NEXT_PUBLIC_API_URL=http://localhost:3001/api
NEXT_PUBLIC_WS_URL=http://localhost:3001
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=your-key-here    # See GOOGLE_MAPS_SETUP.md
```

## Google Maps Integration

The frontend uses Google Maps Places API for city autocomplete. See `GOOGLE_MAPS_SETUP.md` for detailed setup instructions.

**Quick setup:**

1. Get API key from Google Cloud Console
2. Enable Places API and Maps JavaScript API
3. Add to `.env` and `apps/web/.env.local`
4. Restart frontend

## Testing Strategy

- **107 unit tests** covering all service logic
- **Integration tests** for end-to-end API flows (auth, trips, requests, jobs)
- Tests run in isolated database (see `docker-compose.test.yml`)

**Test location:** `backend/test/integration/*.spec.ts`

## Common Workflows

### Adding a New Migration

```bash
# 1. Edit backend/prisma/schema.prisma
# 2. Generate migration
docker-compose exec backend npx prisma migrate dev --name add_new_field
# 3. Migration auto-applied, client regenerated
```

### Debugging WebSocket Issues

```bash
# 1. Check backend logs for socket connections
make logs-backend | grep -i socket

# 2. Verify frontend socket connection
# Open browser console, look for "Socket connected"

# 3. Check user is authenticated (socket requires JWT token)
```

### Testing Payment Flow Locally

Stripe is mocked in development. The payment service uses mock keys and simulates successful transactions. For real Stripe testing:

1. Get test API keys from Stripe dashboard
2. Update `STRIPE_SECRET_KEY` in docker-compose.yml
3. Use Stripe test cards (e.g., 4242 4242 4242 4242)

### Viewing Email Notifications

All emails are captured by Mailpit in development:

- Web UI: http://localhost:8025
- SMTP server runs on port 1025
- No emails are actually sent

## Production Considerations

The app is production-ready with:

- Health checks on all services
- Auto-restart policies
- Persistent volumes for data
- Idempotent migrations (safe to run multiple times)
- Smart initialization scripts (wait for dependencies)

**Not included yet:**

- SSL/TLS certificates (add nginx SSL config)
- Production secrets management (use env vars from secrets manager)
- Horizontal scaling config (add load balancer)
- Full Stripe webhook handling (add endpoint verification)

## Access Points

After running `make up`:

- Frontend: http://localhost:3000
- Backend API: http://localhost:3001/api
- API Documentation (Swagger): http://localhost:3001/api/docs
- Mailpit UI: http://localhost:8025
- Nginx: http://localhost:8080
- Prisma Studio: http://localhost:5555 (when running `make db-studio`)

## Hot Reload

Both backend and frontend have hot reload enabled:

- Backend: NestJS watch mode (auto-restarts on file changes)
- Frontend: Next.js Fast Refresh (instant updates)
- No need to rebuild containers for code changes

## Troubleshooting

**Services won't start:**

```bash
make down && make up
make logs  # check for errors
```

**Port conflicts:**

```bash
lsof -i :3001  # find process using port
make down
```

**Database migration errors:**

```bash
docker-compose exec backend npx prisma generate
make db-migrate
```

**"Migration not found" error:**

```bash
# Regenerate Prisma client
docker-compose exec backend npx prisma generate
```

**Frontend can't connect to backend:**

```bash
# Verify backend is healthy
curl http://localhost:3001/api/health

# Check environment variables
docker-compose exec frontend env | grep NEXT_PUBLIC
```

**Socket.io not connecting:**

```bash
# Ensure user is authenticated (socket requires token)
# Check browser console for connection errors
# Verify NEXT_PUBLIC_WS_URL is set correctly
```

## Additional Documentation

- `README.md` - Comprehensive setup guide
- `GOOGLE_MAPS_SETUP.md` - Google Maps API configuration
- `IMPLEMENTATION_STATUS.md` - Feature implementation status
- `TEST_SUMMARY.md` - Test coverage details
