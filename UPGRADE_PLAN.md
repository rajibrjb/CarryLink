# CarrySpace Framework Upgrade Plan
## Next.js & NestJS Upgrade Strategy

**Created:** 2026-04-28
**Current Status:** Planning Phase
**Target:** Latest stable versions of Next.js and NestJS

---

## 📊 Current State Analysis

### Backend (NestJS)
```json
Current Versions:
- @nestjs/common: ^10.0.0
- @nestjs/core: ^10.0.0
- @nestjs/platform-socket.io: ^10.0.0
- @nestjs/bull: ^10.0.0
- @nestjs/swagger: ^7.0.0
- prisma: ^5.0.0
- socket.io: ^4.6.0
- bull: ^4.12.0
- typescript: ^5.1.0
- node: 22-alpine
```

### Frontend (Next.js)
```json
Current Versions:
- next: ^16.2.4
- react: ^19.2.5
- react-dom: ^19.2.5
- socket.io-client: ^4.6.0
- @tanstack/react-query: ^5.0.0
- tailwindcss: ^3.3.0
- typescript: ^5.2.0
```

---

## 🎯 Upgrade Targets

### Phase 1: Determine Latest Versions
Run these commands to check latest available versions:

```bash
# Backend
cd backend
npm outdated

# Frontend
cd apps/web
npm outdated
```

Expected targets (as of April 2026):
- **NestJS**: v11.x or v12.x (from v10.x)
- **Next.js**: Already on v16.x (likely latest or near-latest)
- **Prisma**: v6.x (from v5.x)
- **Socket.io**: v5.x (from v4.x)
- **TypeScript**: v5.5+ (from v5.1-5.2)

---

## ⚠️ Critical Breaking Changes to Review

### NestJS v10 → v11+ Potential Changes
1. **Dependency Injection Changes**
   - Review provider scopes
   - Check for deprecated decorators
   - Validate lifecycle hooks

2. **WebSocket/Socket.io Integration**
   - Gateway adapter changes
   - Event handler signatures
   - Namespace configuration

3. **Bull Queue Updates**
   - Queue processor signatures
   - Job options schema
   - Redis connection configuration

4. **Swagger/OpenAPI**
   - Schema generation changes
   - Decorator updates
   - DTO validation

5. **Prisma v5 → v6**
   - Migration file format changes
   - Query syntax updates
   - Type generation changes

### Next.js v16.x Updates
1. **App Router Stability**
   - Server Components refinements
   - Metadata API changes
   - Route handlers updates

2. **React 19 Compatibility**
   - Already on React 19 (good!)
   - Ensure all libraries support React 19

3. **Image Optimization**
   - next/image API changes
   - Loader configuration

4. **Middleware**
   - Edge runtime updates
   - Matcher configuration

---

## 📋 Pre-Upgrade Checklist

### 1. Backup & Branch Strategy
```bash
# Create backup branch
git checkout -b backup/pre-upgrade-$(date +%Y%m%d)
git push origin backup/pre-upgrade-$(date +%Y%m%d)

# Create upgrade branch
git checkout -b upgrade/frameworks-latest
```

### 2. Documentation Review
- [ ] Read NestJS migration guide
- [ ] Read Next.js upgrade guide
- [ ] Review Prisma changelog
- [ ] Check Socket.io breaking changes
- [ ] Review all major dependency changelogs

### 3. Test Coverage Verification
```bash
# Backend tests
cd backend
npm run test:cov

# Should have >80% coverage before upgrade
```

### 4. Create Test Environment
```bash
# Clone production data structure (not data)
docker-compose -f docker-compose.test.yml up -d
```

---

## 🔄 Upgrade Execution Plan

### **PHASE 1: Backend Dependencies (NestJS Ecosystem)**
**Estimated Time:** 4-6 hours
**Risk Level:** Medium-High

#### Step 1.1: Update TypeScript & Node Types
```bash
cd backend

# Update TypeScript first
npm install typescript@latest --save-dev
npm install @types/node@latest --save-dev

# Verify build still works
npm run build
```

#### Step 1.2: Update NestJS Core
```bash
# Update all NestJS packages together
npm install \
  @nestjs/common@latest \
  @nestjs/core@latest \
  @nestjs/platform-express@latest \
  @nestjs/platform-socket.io@latest \
  @nestjs/websockets@latest \
  @nestjs/jwt@latest \
  @nestjs/passport@latest \
  @nestjs/config@latest \
  @nestjs/swagger@latest \
  @nestjs/bull@latest \
  @nestjs/schedule@latest

# Update dev dependencies
npm install \
  @nestjs/cli@latest \
  @nestjs/testing@latest \
  --save-dev

# Test build
npm run build
```

**Verification:**
```bash
npm run test
npm run test:integration
npm run start:dev
# Check: http://localhost:3001/api/health
```

#### Step 1.3: Update Prisma
```bash
# Update Prisma
npm install prisma@latest @prisma/client@latest

# Regenerate client
npx prisma generate

# Check for migration warnings
npx prisma migrate dev --create-only --name upgrade-check

# Review migration file, then apply or delete if empty
```

**Critical Files to Review:**
- `prisma/schema.prisma` - Check for deprecated syntax
- `src/**/*.service.ts` - Prisma query changes

#### Step 1.4: Update Socket.io
```bash
# Update Socket.io server
npm install socket.io@latest

# Check adapter if using Redis
npm install @socket.io/redis-adapter@latest
```

**Files to Review:**
- `src/modules/chat/chat.gateway.ts`
- `src/modules/notifications/notifications.gateway.ts`

#### Step 1.5: Update Other Core Dependencies
```bash
npm install \
  bull@latest \
  ioredis@latest \
  stripe@latest \
  @sendgrid/mail@latest \
  bcryptjs@latest \
  class-validator@latest \
  class-transformer@latest \
  zod@latest \
  rxjs@latest
```

#### Step 1.6: Update Testing Dependencies
```bash
npm install --save-dev \
  jest@latest \
  ts-jest@latest \
  @types/jest@latest \
  supertest@latest \
  @types/supertest@latest
```

---

### **PHASE 2: Frontend Dependencies (Next.js Ecosystem)**
**Estimated Time:** 3-5 hours
**Risk Level:** Medium

#### Step 2.1: Update Next.js & React Tooling
```bash
cd apps/web

# Check current Next.js version first
npm outdated next

# Update Next.js (if newer version available)
npm install next@latest

# Update ESLint config
npm install eslint-config-next@latest --save-dev
```

#### Step 2.2: Update React Query
```bash
# Check for v6 or latest
npm install @tanstack/react-query@latest
```

**Files to Review:**
- `app/layout.tsx` - QueryClientProvider setup
- All files using `useQuery`, `useMutation`

#### Step 2.3: Update Radix UI Components
```bash
npm install \
  @radix-ui/react-avatar@latest \
  @radix-ui/react-dialog@latest \
  @radix-ui/react-dropdown-menu@latest \
  @radix-ui/react-select@latest \
  @radix-ui/react-tabs@latest \
  @radix-ui/react-toast@latest
```

#### Step 2.4: Update Socket.io Client
```bash
# Must match server version
npm install socket.io-client@latest
```

**Files to Review:**
- `lib/socket-provider.tsx`
- `hooks/useSocket.ts`
- `hooks/useJobChat.ts`

#### Step 2.5: Update Form & Validation
```bash
npm install \
  react-hook-form@latest \
  @hookform/resolvers@latest \
  zod@latest
```

#### Step 2.6: Update Styling & UI
```bash
npm install \
  tailwindcss@latest \
  autoprefixer@latest \
  postcss@latest \
  class-variance-authority@latest \
  tailwind-merge@latest \
  clsx@latest
```

#### Step 2.7: Update Testing Tools
```bash
npm install --save-dev \
  @playwright/test@latest \
  @testing-library/react@latest \
  @testing-library/jest-dom@latest \
  jest@latest
```

#### Step 2.8: Update Other Dependencies
```bash
npm install \
  axios@latest \
  date-fns@latest \
  zustand@latest \
  @react-google-maps/api@latest
```

---

### **PHASE 3: Code Migration & Fixes**
**Estimated Time:** 6-10 hours
**Risk Level:** High

#### Step 3.1: Fix TypeScript Errors
```bash
# Backend
cd backend
npm run build
# Fix all type errors

# Frontend
cd apps/web
npm run build
# Fix all type errors
```

#### Step 3.2: Update Deprecated APIs

**Backend Changes:**
```typescript
// Check these patterns across codebase:

// 1. NestJS Decorators
// OLD: @Body() may have changed
// NEW: Check official docs

// 2. Prisma Queries
// OLD: Some findMany options
// NEW: Updated syntax

// 3. Bull Queue
// OLD: Queue processor signature
// NEW: Updated interfaces

// 4. Socket.io Events
// OLD: emit signatures
// NEW: Type-safe emit
```

**Frontend Changes:**
```typescript
// Check these patterns:

// 1. Server Components vs Client Components
// Ensure 'use client' is on all interactive components

// 2. Metadata API
// Check app/layout.tsx and other metadata exports

// 3. Route Handlers
// Update any API routes in app directory

// 4. Image Component
// Verify next/image usage
```

#### Step 3.3: Update Configuration Files

**backend/tsconfig.json:**
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022"],
    "module": "commonjs",
    "moduleResolution": "node",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "declaration": true,
    "outDir": "./dist",
    "baseUrl": "./",
    "incremental": true,
    "experimentalDecorators": true,
    "emitDecoratorMetadata": true
  }
}
```

**apps/web/tsconfig.json:**
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["dom", "dom.iterable", "ES2022"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [
      {
        "name": "next"
      }
    ],
    "paths": {
      "@/*": ["./*"]
    }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
```

**apps/web/next.config.mjs:**
```javascript
/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  swcMinify: true,
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
    ],
  },
  // Add any new Next.js 16+ features
}

export default nextConfig
```

---

### **PHASE 4: Testing & Validation**
**Estimated Time:** 4-6 hours
**Risk Level:** Critical

#### Step 4.1: Unit Tests
```bash
# Backend
cd backend
npm run test:cov
# Target: >80% coverage maintained

# Frontend
cd apps/web
npm run test
```

#### Step 4.2: Integration Tests
```bash
cd backend
npm run test:integration
```

#### Step 4.3: E2E Tests (if implemented)
```bash
cd apps/web
npm run test:e2e
```

#### Step 4.4: Manual Testing Checklist
- [ ] User registration & login
- [ ] Create trip
- [ ] Create delivery request
- [ ] Create job offer
- [ ] Real-time notifications (bell icon)
- [ ] Email notifications (check Mailpit)
- [ ] Live chat functionality
- [ ] Job acceptance flow
- [ ] Job rejection flow
- [ ] Payment flow
- [ ] Job status transitions (pickup, transit, deliver, complete)
- [ ] WebSocket reconnection
- [ ] File uploads (if applicable)

#### Step 4.5: Performance Testing
```bash
# Check bundle sizes
cd apps/web
npm run build
# Review .next/analyze or build output

# Check backend startup time
cd backend
time npm run start:dev
```

---

### **PHASE 5: Docker & Deployment**
**Estimated Time:** 2-3 hours
**Risk Level:** Medium

#### Step 5.1: Update Docker Images
```dockerfile
# backend/Dockerfile.dev
FROM node:22-alpine
# Ensure Node 22 is still recommended, or update to Node 24 if available

# apps/web/Dockerfile.dev
FROM node:22-alpine
```

#### Step 5.2: Update docker-compose.yml
```yaml
# No changes needed unless:
# - PostgreSQL version update
# - Redis version update
# - Adding new services
```

#### Step 5.3: Rebuild Containers
```bash
# Clean build
docker-compose down -v
docker system prune -f
docker-compose build --no-cache
docker-compose up -d

# Verify all services healthy
docker-compose ps
```

#### Step 5.4: Test Full Stack
```bash
# Backend health check
curl http://localhost:3001/api/health

# Frontend health check
curl http://localhost:3000

# WebSocket test (notifications)
# Open browser console and check WebSocket connection

# Mailpit UI
open http://localhost:8025
```

---

## 🔧 Common Issues & Solutions

### Issue 1: Prisma Migration Conflicts
```bash
# Reset database (DEV ONLY!)
npx prisma migrate reset

# Or create new migration
npx prisma migrate dev --name post-upgrade-fixes
```

### Issue 2: Socket.io Connection Issues
```typescript
// Check CORS configuration
// backend/src/modules/chat/chat.gateway.ts
@WebSocketGateway({
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
  },
  namespace: '/chat', // Ensure namespace matches client
})
```

### Issue 3: Next.js Build Errors
```bash
# Clear Next.js cache
rm -rf apps/web/.next
npm run build
```

### Issue 4: Type Errors After Upgrade
```bash
# Regenerate types
cd backend
npx prisma generate

cd apps/web
# Restart TypeScript server in VSCode
# Cmd+Shift+P → "TypeScript: Restart TS Server"
```

### Issue 5: Module Resolution Issues
```bash
# Clear all node_modules and reinstall
rm -rf node_modules package-lock.json
npm install
```

---

## 📊 Rollback Plan

### If Critical Issues Arise:

#### Quick Rollback (< 1 hour old)
```bash
# Rollback commits
git reset --hard HEAD~5  # Adjust number as needed
git push origin upgrade/frameworks-latest --force

# Rebuild containers
docker-compose down
docker-compose up --build
```

#### Full Rollback (Any time)
```bash
# Switch to backup branch
git checkout backup/pre-upgrade-$(date +%Y%m%d)

# Rebuild
docker-compose down -v
docker-compose up --build -d

# Restore database if needed
# (Have database backup ready before upgrade!)
```

---

## 📈 Post-Upgrade Tasks

### 1. Update Documentation
- [ ] Update README.md with new version numbers
- [ ] Update package.json descriptions
- [ ] Document any API changes
- [ ] Update developer setup guide

### 2. Performance Baseline
```bash
# Run lighthouse on frontend
npx lighthouse http://localhost:3000 --view

# Backend response time benchmarks
# (Use Apache Bench or similar)
ab -n 1000 -c 10 http://localhost:3001/api/health
```

### 3. Monitoring Setup
- [ ] Check error tracking (Sentry/similar)
- [ ] Verify logging still works
- [ ] Test alerts and notifications

### 4. Team Communication
- [ ] Notify team of upgrade completion
- [ ] Share migration notes
- [ ] Schedule knowledge sharing session

---

## 🎯 Success Criteria

Upgrade is considered successful when:

- ✅ All tests pass (unit, integration, E2E)
- ✅ Build completes without errors
- ✅ All features work in dev environment
- ✅ Performance metrics within 10% of previous
- ✅ No TypeScript errors
- ✅ Docker containers start successfully
- ✅ WebSocket connections stable
- ✅ No console errors in browser
- ✅ Email system functional
- ✅ Database migrations successful

---

## 📅 Estimated Timeline

| Phase | Duration | Dependencies |
|-------|----------|--------------|
| Phase 1: Backend Deps | 4-6 hours | None |
| Phase 2: Frontend Deps | 3-5 hours | None (can run parallel) |
| Phase 3: Code Migration | 6-10 hours | Phase 1 & 2 complete |
| Phase 4: Testing | 4-6 hours | Phase 3 complete |
| Phase 5: Docker/Deploy | 2-3 hours | Phase 4 complete |
| **Total** | **19-30 hours** | ~2-4 days |

---

## 📝 Notes

### Important Considerations:
1. **Do NOT upgrade in production first** - Always test in dev/staging
2. **Take database backup** before any Prisma migrations
3. **Keep backup branch** for at least 2 weeks post-upgrade
4. **Monitor error logs** closely for first 48 hours after upgrade
5. **Socket.io version sync** - Server and client must match major versions
6. **React 19** - Already on latest, good position for Next.js compatibility

### Breaking Change Hotspots:
- ✋ Prisma schema syntax
- ✋ Bull queue processors
- ✋ Socket.io event signatures
- ✋ NestJS decorator changes
- ✋ Next.js metadata API
- ✋ TypeScript strict mode issues

### Low Risk Areas:
- ✅ React 19 already implemented
- ✅ Next.js App Router already in use
- ✅ Modern TypeScript (5.x)
- ✅ Zustand (stable API)
- ✅ TailwindCSS (stable)

---

## 🚀 Quick Start Commands

```bash
# 1. Create backup
git checkout -b backup/pre-upgrade-$(date +%Y%m%d)
git push origin backup/pre-upgrade-$(date +%Y%m%d)

# 2. Create upgrade branch
git checkout -b upgrade/frameworks-latest

# 3. Backend upgrade
cd backend
npm install \
  @nestjs/common@latest \
  @nestjs/core@latest \
  prisma@latest \
  @prisma/client@latest

npm run build && npm run test

# 4. Frontend upgrade
cd ../apps/web
npm install \
  next@latest \
  @tanstack/react-query@latest

npm run build

# 5. Test full stack
cd ../..
docker-compose up --build

# 6. Run tests
# Manual testing checklist above
```

---

**End of Upgrade Plan**

Remember: Measure twice, upgrade once! 🎯
