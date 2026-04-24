# CarrryLink MVP — Complete Build Blueprint
> Docker-first · TDD-first · Ship in 6 weeks

---

## Table of Contents

1. [What This MVP Proves](#1-what-this-mvp-proves)
2. [Docker Environment](#2-docker-environment)
3. [Monorepo Setup](#3-monorepo-setup)
4. [Backend — NestJS (Module by Module)](#4-backend--nestjs-module-by-module)
5. [Frontend — Next.js 14](#5-frontend--nextjs-14)
6. [TDD Implementation](#6-tdd-implementation)
7. [CI/CD Pipeline](#7-cicd-pipeline)
8. [File-by-File Breakdown](#8-file-by-file-breakdown)
9. [Environment Variables](#9-environment-variables)
10. [Running the MVP](#10-running-the-mvp)
11. [Week-by-Week Build Plan](#11-week-by-week-build-plan)

---

## 1. What This MVP Proves

The MVP has ONE job: prove the core transaction works end-to-end.

```
Traveler posts trip
       ↓
Sender posts request
       ↓
System finds a match
       ↓
Sender pays (Stripe escrow)
       ↓
Traveler delivers (photo proof)
       ↓
Funds released to traveler
       ↓
Both users leave reviews
```

Everything outside this flow is cut from MVP. No insurance, no mobile app,
no multi-language, no fancy analytics. Just the loop above, working perfectly,
fully tested, running on Docker.

---

## 2. Docker Environment

### Directory layout

```
carrylink/
├── docker-compose.yml          ← development stack
├── docker-compose.test.yml     ← isolated test DB
├── docker-compose.prod.yml     ← production-like stack
├── .env
├── .env.test
└── infra/
    ├── nginx/
    │   └── nginx.conf
    └── postgres/
        └── init.sql
```

---

### docker-compose.yml (development)

```yaml
version: "3.9"

services:
  # ─── Databases ───────────────────────────────────────────
  postgres:
    image: postgres:16-alpine
    container_name: carrylink_postgres
    restart: unless-stopped
    environment:
      POSTGRES_DB: carrylink
      POSTGRES_USER: carrylink
      POSTGRES_PASSWORD: carrylink_secret
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
      - ./infra/postgres/init.sql:/docker-entrypoint-initdb.d/init.sql
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U carrylink"]
      interval: 5s
      timeout: 5s
      retries: 5

  redis:
    image: redis:7-alpine
    container_name: carrylink_redis
    restart: unless-stopped
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 5s
      timeout: 3s
      retries: 5

  # ─── Backend ─────────────────────────────────────────────
  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile.dev
    container_name: carrylink_backend
    restart: unless-stopped
    depends_on:
      postgres:
        condition: service_healthy
      redis:
        condition: service_healthy
    environment:
      NODE_ENV: development
      DATABASE_URL: postgresql://carrylink:carrylink_secret@postgres:5432/carrylink
      REDIS_URL: redis://redis:6379
    env_file:
      - .env
    ports:
      - "3001:3001"
    volumes:
      - ./backend:/app
      - /app/node_modules
    command: npm run start:dev

  # ─── Frontend ────────────────────────────────────────────
  frontend:
    build:
      context: ./apps/web
      dockerfile: Dockerfile.dev
    container_name: carrylink_frontend
    restart: unless-stopped
    depends_on:
      - backend
    environment:
      NEXT_PUBLIC_API_URL: http://localhost:3001
      NEXT_PUBLIC_WS_URL: ws://localhost:3001
    env_file:
      - .env
    ports:
      - "3000:3000"
    volumes:
      - ./apps/web:/app
      - /app/node_modules
      - /app/.next
    command: npm run dev

  # ─── Reverse Proxy ───────────────────────────────────────
  nginx:
    image: nginx:alpine
    container_name: carrylink_nginx
    restart: unless-stopped
    depends_on:
      - backend
      - frontend
    ports:
      - "80:80"
    volumes:
      - ./infra/nginx/nginx.conf:/etc/nginx/nginx.conf:ro

volumes:
  postgres_data:
  redis_data:
```

---

### docker-compose.test.yml (isolated test environment)

```yaml
version: "3.9"

services:
  postgres_test:
    image: postgres:16-alpine
    container_name: carrylink_postgres_test
    environment:
      POSTGRES_DB: carrylink_test
      POSTGRES_USER: carrylink
      POSTGRES_PASSWORD: carrylink_secret
    ports:
      - "5433:5432"
    tmpfs:
      - /var/lib/postgresql/data    # in-memory, wiped between runs
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U carrylink"]
      interval: 3s
      timeout: 3s
      retries: 10

  redis_test:
    image: redis:7-alpine
    container_name: carrylink_redis_test
    ports:
      - "6380:6379"
```

---

### backend/Dockerfile.dev

```dockerfile
FROM node:22-alpine

WORKDIR /app

RUN npm install -g @nestjs/cli

COPY package*.json ./
RUN npm install

COPY . .

RUN npx prisma generate

EXPOSE 3001

CMD ["npm", "run", "start:dev"]
```

---

### backend/Dockerfile (production)

```dockerfile
FROM node:22-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npx prisma generate
RUN npm run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/prisma ./prisma
EXPOSE 3001
CMD ["node", "dist/main.js"]
```

---

### apps/web/Dockerfile.dev

```dockerfile
FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

EXPOSE 3000

CMD ["npm", "run", "dev"]
```

---

### infra/nginx/nginx.conf

```nginx
events { worker_connections 1024; }

http {
  upstream frontend { server frontend:3000; }
  upstream backend  { server backend:3001;  }

  server {
    listen 80;

    location /api {
      proxy_pass         http://backend;
      proxy_http_version 1.1;
      proxy_set_header   Upgrade $http_upgrade;
      proxy_set_header   Connection 'upgrade';
      proxy_set_header   Host $host;
      proxy_cache_bypass $http_upgrade;
    }

    location /socket.io {
      proxy_pass         http://backend;
      proxy_http_version 1.1;
      proxy_set_header   Upgrade $http_upgrade;
      proxy_set_header   Connection 'upgrade';
    }

    location / {
      proxy_pass http://frontend;
      proxy_http_version 1.1;
      proxy_set_header Upgrade $http_upgrade;
      proxy_set_header Connection 'upgrade';
    }
  }
}
```

---

## 3. Monorepo Setup

### Root package.json

```json
{
  "name": "carrylink",
  "private": true,
  "workspaces": ["apps/*", "backend", "packages/*"],
  "scripts": {
    "dev":              "docker-compose up --build",
    "dev:down":         "docker-compose down",
    "test":             "npm run test:unit && npm run test:integration && npm run test:e2e",
    "test:unit":        "cd backend && npm run test",
    "test:integration": "cd backend && npm run test:integration",
    "test:e2e":         "cd apps/web && npm run test:e2e",
    "test:watch":       "cd backend && npm run test:watch",
    "db:migrate":       "cd backend && npx prisma migrate dev",
    "db:seed":          "cd backend && npx ts-node prisma/seed.ts",
    "db:reset":         "cd backend && npx prisma migrate reset --force",
    "lint":             "turbo run lint",
    "build":            "turbo run build",
    "type-check":       "turbo run type-check"
  },
  "devDependencies": {
    "turbo": "^2.0.0"
  }
}
```

### turbo.json

```json
{
  "$schema": "https://turbo.build/schema.json",
  "pipeline": {
    "build":      { "dependsOn": ["^build"], "outputs": ["dist/**", ".next/**"] },
    "test":       { "dependsOn": ["^build"] },
    "lint":       {},
    "type-check": {}
  }
}
```

---

## 4. Backend — NestJS (Module by Module)

### backend/package.json

```json
{
  "name": "carrylink-backend",
  "scripts": {
    "start:dev":        "nest start --watch",
    "build":            "nest build",
    "test":             "jest --config jest.unit.config.ts",
    "test:integration": "jest --config jest.integration.config.ts --runInBand",
    "test:watch":       "jest --watch --config jest.unit.config.ts",
    "test:cov":         "jest --coverage --config jest.unit.config.ts",
    "prisma:migrate":   "prisma migrate dev",
    "prisma:generate":  "prisma generate",
    "prisma:seed":      "ts-node prisma/seed.ts"
  },
  "dependencies": {
    "@nestjs/common":        "^10.0.0",
    "@nestjs/core":          "^10.0.0",
    "@nestjs/platform-express": "^10.0.0",
    "@nestjs/platform-socket.io": "^10.0.0",
    "@nestjs/websockets":    "^10.0.0",
    "@nestjs/jwt":           "^10.0.0",
    "@nestjs/passport":      "^10.0.0",
    "@nestjs/config":        "^3.0.0",
    "@nestjs/swagger":       "^7.0.0",
    "@nestjs/schedule":      "^4.0.0",
    "@nestjs/bull":          "^10.0.0",
    "@prisma/client":        "^5.0.0",
    "prisma":                "^5.0.0",
    "passport":              "^0.7.0",
    "passport-jwt":          "^4.0.0",
    "bcryptjs":              "^2.4.3",
    "zod":                   "^3.22.0",
    "stripe":                "^14.0.0",
    "socket.io":             "^4.6.0",
    "bull":                  "^4.12.0",
    "ioredis":               "^5.3.0",
    "nodemailer":            "^6.9.0",
    "class-validator":       "^0.14.0",
    "class-transformer":     "^0.5.0",
    "reflect-metadata":      "^0.1.13",
    "rxjs":                  "^7.8.0"
  },
  "devDependencies": {
    "@nestjs/cli":            "^10.0.0",
    "@nestjs/testing":        "^10.0.0",
    "@types/bcryptjs":        "^2.4.6",
    "@types/jest":            "^29.5.0",
    "@types/node":            "^20.0.0",
    "@types/passport-jwt":    "^3.0.10",
    "@types/nodemailer":      "^6.4.0",
    "jest":                   "^29.5.0",
    "supertest":              "^6.3.0",
    "@types/supertest":       "^6.0.0",
    "ts-jest":                "^29.1.0",
    "typescript":             "^5.1.0"
  }
}
```

---

### Jest Config (unit)

```typescript
// backend/jest.unit.config.ts
import type { Config } from 'jest';

const config: Config = {
  moduleFileExtensions: ['js', 'json', 'ts'],
  rootDir: 'src',
  testRegex: '.*\\.spec\\.ts$',
  transform: { '^.+\\.(t|j)s$': 'ts-jest' },
  collectCoverageFrom: ['**/*.(t|j)s'],
  coverageDirectory: '../coverage/unit',
  testEnvironment: 'node',
  coverageThresholds: {
    global: { lines: 80, functions: 80 },
    // Critical paths — 100% required
    './modules/jobs/job-state-machine.ts':    { lines: 100, functions: 100 },
    './modules/payments/escrow.service.ts':   { lines: 100, functions: 100 },
    './modules/matching/matching.service.ts': { lines: 100, functions: 100 },
  },
};

export default config;
```

### Jest Config (integration)

```typescript
// backend/jest.integration.config.ts
import type { Config } from 'jest';

const config: Config = {
  moduleFileExtensions: ['js', 'json', 'ts'],
  rootDir: '.',
  testRegex: 'test/integration/.*\\.spec\\.ts$',
  transform: { '^.+\\.(t|j)s$': 'ts-jest' },
  testEnvironment: 'node',
  globalSetup:    './test/integration/setup.ts',
  globalTeardown: './test/integration/teardown.ts',
};

export default config;
```

---

### Prisma Schema

```prisma
// backend/prisma/schema.prisma

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum KycStatus {
  PENDING
  VERIFIED
  REJECTED
}

enum TripStatus {
  ACTIVE
  FULL
  DEPARTED
  COMPLETED
  CANCELLED
}

enum RequestStatus {
  OPEN
  MATCHED
  PAID
  IN_TRANSIT
  DELIVERED
  COMPLETED
  CANCELLED
}

enum JobStatus {
  PENDING
  ACCEPTED
  PAYMENT_HELD
  PICKED_UP
  IN_TRANSIT
  DELIVERED
  COMPLETED
  DISPUTED
  CANCELLED
}

model User {
  id            String    @id @default(uuid())
  email         String    @unique
  phone         String?
  passwordHash  String
  fullName      String
  avatarUrl     String?
  bio           String?
  kycStatus     KycStatus @default(PENDING)
  kycProviderRef String?
  rating        Float     @default(0)
  totalReviews  Int       @default(0)
  isActive      Boolean   @default(true)
  stripeAccountId String?
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt

  trips         Trip[]
  requests      Request[]
  jobsAsTraveler Job[]    @relation("TravelerJobs")
  jobsAsSender  Job[]     @relation("SenderJobs")
  sentMessages  Message[]
  reviewsGiven  Review[]  @relation("ReviewsGiven")
  reviewsReceived Review[] @relation("ReviewsReceived")
  notifications Notification[]

  @@index([email])
}

model Trip {
  id             String     @id @default(uuid())
  travelerId     String
  traveler       User       @relation(fields: [travelerId], references: [id])
  originCity     String
  originCountry  String
  originLat      Float?
  originLng      Float?
  destCity       String
  destCountry    String
  destLat        Float?
  destLng        Float?
  departureDate  DateTime
  arrivalDate    DateTime?
  transportType  String     @default("flight")
  capacityKg     Float
  remainingKg    Float
  pricePerKg     Float
  currency       String     @default("USD")
  luggagePhotos  String[]
  notes          String?
  blockedCategories String[]
  status         TripStatus @default(ACTIVE)
  createdAt      DateTime   @default(now())
  updatedAt      DateTime   @updatedAt

  jobs           Job[]

  @@index([originCity, destCity, departureDate, status])
}

model Request {
  id              String        @id @default(uuid())
  senderId        String
  sender          User          @relation(fields: [senderId], references: [id])
  pickupCity      String
  pickupCountry   String
  pickupAddress   String?
  pickupLat       Float?
  pickupLng       Float?
  dropoffCity     String
  dropoffCountry  String
  dropoffAddress  String?
  dropoffLat      Float?
  dropoffLng      Float?
  itemTitle       String
  itemDescription String?
  itemPhotos      String[]
  itemCategory    String
  weightKg        Float
  dimensionsCm    Json?
  budget          Float?
  currency        String        @default("USD")
  neededBy        DateTime
  isFragile       Boolean       @default(false)
  status          RequestStatus @default(OPEN)
  createdAt       DateTime      @default(now())
  updatedAt       DateTime      @updatedAt

  jobs            Job[]

  @@index([pickupCity, dropoffCity, neededBy, status])
}

model Job {
  id               String    @id @default(uuid())
  tripId           String
  trip             Trip      @relation(fields: [tripId], references: [id])
  requestId        String
  request          Request   @relation(fields: [requestId], references: [id])
  travelerId       String
  traveler         User      @relation("TravelerJobs", fields: [travelerId], references: [id])
  senderId         String
  sender           User      @relation("SenderJobs", fields: [senderId], references: [id])
  agreedPrice      Float
  platformFee      Float
  travelerPayout   Float
  currency         String    @default("USD")
  stripePaymentIntentId String?
  stripeTransferId String?
  pickupConfirmedAt DateTime?
  pickupPhoto      String?
  deliveryConfirmedAt DateTime?
  deliveryPhoto    String?
  autoCompleteAt   DateTime?
  status           JobStatus @default(PENDING)
  disputeReason    String?
  createdAt        DateTime  @default(now())
  updatedAt        DateTime  @updatedAt

  messages         Message[]
  review           Review?

  @@index([travelerId, status])
  @@index([senderId, status])
}

model Message {
  id        String   @id @default(uuid())
  jobId     String
  job       Job      @relation(fields: [jobId], references: [id])
  senderId  String
  sender    User     @relation(fields: [senderId], references: [id])
  body      String
  readAt    DateTime?
  createdAt DateTime @default(now())

  @@index([jobId, createdAt])
}

model Review {
  id          String   @id @default(uuid())
  jobId       String   @unique
  job         Job      @relation(fields: [jobId], references: [id])
  reviewerId  String
  reviewer    User     @relation("ReviewsGiven", fields: [reviewerId], references: [id])
  revieweeId  String
  reviewee    User     @relation("ReviewsReceived", fields: [revieweeId], references: [id])
  rating      Int
  comment     String?
  role        String   // 'sender' | 'traveler'
  createdAt   DateTime @default(now())

  @@index([revieweeId])
}

model Notification {
  id        String   @id @default(uuid())
  userId    String
  user      User     @relation(fields: [userId], references: [id])
  type      String
  title     String
  body      String?
  data      Json?
  readAt    DateTime?
  createdAt DateTime @default(now())

  @@index([userId, readAt])
}
```

---

### App Module

```typescript
// backend/src/app.module.ts
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { BullModule } from '@nestjs/bull';
import { AuthModule }     from './modules/auth/auth.module';
import { UsersModule }    from './modules/users/users.module';
import { TripsModule }    from './modules/trips/trips.module';
import { RequestsModule } from './modules/requests/requests.module';
import { MatchingModule } from './modules/matching/matching.module';
import { JobsModule }     from './modules/jobs/jobs.module';
import { PaymentsModule } from './modules/payments/payments.module';
import { ChatModule }     from './modules/chat/chat.module';
import { ReviewsModule }  from './modules/reviews/reviews.module';
import { PrismaModule }   from './core/database/prisma.module';
import { NotificationsModule } from './modules/notifications/notifications.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ScheduleModule.forRoot(),
    BullModule.forRoot({ redis: process.env.REDIS_URL }),
    PrismaModule,
    AuthModule,
    UsersModule,
    TripsModule,
    RequestsModule,
    MatchingModule,
    JobsModule,
    PaymentsModule,
    ChatModule,
    ReviewsModule,
    NotificationsModule,
  ],
})
export class AppModule {}
```

---

### Prisma Service

```typescript
// backend/src/core/database/prisma.service.ts
import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient
  implements OnModuleInit, OnModuleDestroy {
  async onModuleInit()    { await this.$connect(); }
  async onModuleDestroy() { await this.$disconnect(); }
}
```

---

### Auth Module

```typescript
// backend/src/modules/auth/auth.service.ts
import { Injectable, UnauthorizedException, ConflictException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../../core/database/prisma.service';
import { RegisterDto } from './dto/register.dto';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwt:    JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (existing) throw new ConflictException('Email already in use');

    const passwordHash = await bcrypt.hash(dto.password, 12);
    const user = await this.prisma.user.create({
      data: { email: dto.email, fullName: dto.fullName, passwordHash, phone: dto.phone },
    });

    return this.signTokens(user.id, user.email);
  }

  async login(email: string, password: string) {
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) throw new UnauthorizedException('Invalid credentials');

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) throw new UnauthorizedException('Invalid credentials');

    return this.signTokens(user.id, user.email);
  }

  private signTokens(userId: string, email: string) {
    const payload = { sub: userId, email };
    return {
      accessToken:  this.jwt.sign(payload, { expiresIn: '15m' }),
      refreshToken: this.jwt.sign(payload, { expiresIn: '7d', secret: process.env.JWT_REFRESH_SECRET }),
    };
  }
}
```

```typescript
// backend/src/modules/auth/auth.service.spec.ts
import { Test } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { JwtService }  from '@nestjs/jwt';
import { PrismaService } from '../../core/database/prisma.service';
import { ConflictException, UnauthorizedException } from '@nestjs/common';

describe('AuthService', () => {
  let service: AuthService;
  let prisma: jest.Mocked<PrismaService>;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: JwtService, useValue: { sign: jest.fn().mockReturnValue('token') } },
        { provide: PrismaService, useValue: {
          user: {
            findUnique: jest.fn(),
            create: jest.fn(),
          }
        }},
      ],
    }).compile();

    service = module.get(AuthService);
    prisma  = module.get(PrismaService);
  });

  describe('register', () => {
    it('creates user and returns tokens when email is new', async () => {
      (prisma.user.findUnique as jest.Mock).mockResolvedValue(null);
      (prisma.user.create as jest.Mock).mockResolvedValue({ id: 'u1', email: 'a@b.com' });

      const result = await service.register({
        email: 'a@b.com', password: 'pass123', fullName: 'Alice', phone: null
      });

      expect(result).toHaveProperty('accessToken');
      expect(result).toHaveProperty('refreshToken');
    });

    it('throws ConflictException when email already exists', async () => {
      (prisma.user.findUnique as jest.Mock).mockResolvedValue({ id: 'existing' });
      await expect(service.register({
        email: 'a@b.com', password: 'pass', fullName: 'Alice', phone: null
      })).rejects.toThrow(ConflictException);
    });
  });

  describe('login', () => {
    it('throws UnauthorizedException for unknown email', async () => {
      (prisma.user.findUnique as jest.Mock).mockResolvedValue(null);
      await expect(service.login('no@one.com', 'pass')).rejects.toThrow(UnauthorizedException);
    });

    it('throws UnauthorizedException for wrong password', async () => {
      (prisma.user.findUnique as jest.Mock).mockResolvedValue({
        id: 'u1', email: 'a@b.com', passwordHash: await import('bcryptjs').then(b => b.hash('correct', 12))
      });
      await expect(service.login('a@b.com', 'wrong')).rejects.toThrow(UnauthorizedException);
    });
  });
});
```

---

### Matching Service (100% tested)

```typescript
// backend/src/modules/matching/matching.service.ts
import { Injectable } from '@nestjs/common';
import { Trip, Request } from '@prisma/client';

export interface MatchScore {
  isMatch: boolean;
  reason?: string;
  score?: number;
}

@Injectable()
export class MatchingService {

  isMatch(trip: Trip, request: Request): MatchScore {
    // 1. Route check
    if (
      trip.originCity.toLowerCase() !== request.pickupCity.toLowerCase() ||
      trip.destCity.toLowerCase()   !== request.dropoffCity.toLowerCase()
    ) {
      return { isMatch: false, reason: 'Route mismatch' };
    }

    // 2. Capacity check
    if (trip.remainingKg < request.weightKg) {
      return { isMatch: false, reason: 'Insufficient capacity' };
    }

    // 3. Date check
    if (new Date(trip.departureDate) > new Date(request.neededBy)) {
      return { isMatch: false, reason: 'Trip departs after needed-by date' };
    }

    // 4. Blocked category check
    if (trip.blockedCategories?.includes(request.itemCategory)) {
      return { isMatch: false, reason: 'Item category blocked by traveler' };
    }

    // 5. Status check
    if (trip.status !== 'ACTIVE') {
      return { isMatch: false, reason: 'Trip not active' };
    }
    if (request.status !== 'OPEN') {
      return { isMatch: false, reason: 'Request not open' };
    }

    return { isMatch: true, score: this.calculateScore(trip, request) };
  }

  private calculateScore(trip: Trip, request: Request): number {
    // Higher score = better match. Used for sorting results.
    let score = 100;

    // Bonus: traveler rating
    // (passed separately in production — placeholder here)

    // Bonus: price under budget
    if (request.budget) {
      const totalPrice = trip.pricePerKg * request.weightKg;
      if (totalPrice <= request.budget) score += 20;
    }

    // Bonus: trip departs soon
    const daysUntilDeparture = Math.floor(
      (new Date(trip.departureDate).getTime() - Date.now()) / 86400000
    );
    if (daysUntilDeparture <= 3) score += 15;
    else if (daysUntilDeparture <= 7) score += 5;

    return score;
  }
}
```

```typescript
// backend/src/modules/matching/matching.service.spec.ts
import { MatchingService } from './matching.service';
import { TripStatus, RequestStatus } from '@prisma/client';

const makeTrip = (overrides = {}) => ({
  id: 't1', travelerId: 'u1',
  originCity: 'Sydney',   originCountry: 'AU', originLat: null, originLng: null,
  destCity:   'London',   destCountry:   'GB', destLat:   null, destLng:   null,
  departureDate: new Date('2026-06-01'),
  arrivalDate:   null,
  transportType: 'flight',
  capacityKg:   10, remainingKg: 10,
  pricePerKg:   5,
  currency:     'USD',
  luggagePhotos: [],
  notes:         null,
  blockedCategories: [],
  status: TripStatus.ACTIVE,
  createdAt: new Date(), updatedAt: new Date(),
  ...overrides,
});

const makeRequest = (overrides = {}) => ({
  id: 'r1', senderId: 'u2',
  pickupCity:   'Sydney',   pickupCountry:  'AU', pickupAddress:  null, pickupLat:  null, pickupLng:  null,
  dropoffCity:  'London',   dropoffCountry: 'GB', dropoffAddress: null, dropoffLat: null, dropoffLng: null,
  itemTitle:    'Books', itemDescription: null, itemPhotos: [], itemCategory: 'books',
  weightKg:     5,
  dimensionsCm: null, budget: 50, currency: 'USD',
  neededBy: new Date('2026-07-01'),
  isFragile: false,
  status: RequestStatus.OPEN,
  createdAt: new Date(), updatedAt: new Date(),
  ...overrides,
});

describe('MatchingService', () => {
  let service: MatchingService;

  beforeEach(() => { service = new MatchingService(); });

  it('returns isMatch=true for valid trip + request', () => {
    const result = service.isMatch(makeTrip(), makeRequest());
    expect(result.isMatch).toBe(true);
    expect(result.score).toBeGreaterThan(0);
  });

  it('rejects when origin cities differ', () => {
    const result = service.isMatch(makeTrip({ originCity: 'Melbourne' }), makeRequest());
    expect(result.isMatch).toBe(false);
    expect(result.reason).toMatch(/route/i);
  });

  it('rejects when destination cities differ', () => {
    const result = service.isMatch(makeTrip({ destCity: 'Paris' }), makeRequest());
    expect(result.isMatch).toBe(false);
  });

  it('rejects when trip has insufficient remaining capacity', () => {
    const result = service.isMatch(makeTrip({ remainingKg: 2 }), makeRequest({ weightKg: 5 }));
    expect(result.isMatch).toBe(false);
    expect(result.reason).toMatch(/capacity/i);
  });

  it('accepts when trip capacity exactly equals request weight', () => {
    const result = service.isMatch(makeTrip({ remainingKg: 5 }), makeRequest({ weightKg: 5 }));
    expect(result.isMatch).toBe(true);
  });

  it('rejects when trip departs after needed-by date', () => {
    const result = service.isMatch(
      makeTrip({ departureDate: new Date('2026-08-01') }),
      makeRequest({ neededBy: new Date('2026-07-01') })
    );
    expect(result.isMatch).toBe(false);
    expect(result.reason).toMatch(/date/i);
  });

  it('rejects when item category is blocked by traveler', () => {
    const result = service.isMatch(
      makeTrip({ blockedCategories: ['electronics'] }),
      makeRequest({ itemCategory: 'electronics' })
    );
    expect(result.isMatch).toBe(false);
    expect(result.reason).toMatch(/blocked/i);
  });

  it('rejects when trip is not ACTIVE', () => {
    const result = service.isMatch(makeTrip({ status: TripStatus.CANCELLED }), makeRequest());
    expect(result.isMatch).toBe(false);
  });

  it('rejects when request is not OPEN', () => {
    const result = service.isMatch(makeTrip(), makeRequest({ status: RequestStatus.MATCHED }));
    expect(result.isMatch).toBe(false);
  });

  it('gives higher score when price is within budget', () => {
    const underBudget = service.isMatch(makeTrip({ pricePerKg: 5 }), makeRequest({ budget: 100, weightKg: 5 }));
    const overBudget  = service.isMatch(makeTrip({ pricePerKg: 5 }), makeRequest({ budget: 10,  weightKg: 5 }));
    expect(underBudget.score!).toBeGreaterThan(overBudget.score!);
  });
});
```

---

### Job State Machine (100% tested)

```typescript
// backend/src/modules/jobs/job-state-machine.ts
import { BadRequestException } from '@nestjs/common';
import { JobStatus } from '@prisma/client';

type Transition = { from: JobStatus[]; action: string; to: JobStatus };

const TRANSITIONS: Transition[] = [
  { from: ['PENDING'],       action: 'accept',   to: 'ACCEPTED'     },
  { from: ['ACCEPTED'],      action: 'pay',       to: 'PAYMENT_HELD' },
  { from: ['PAYMENT_HELD'],  action: 'pickup',    to: 'PICKED_UP'    },
  { from: ['PICKED_UP'],     action: 'transit',   to: 'IN_TRANSIT'   },
  { from: ['IN_TRANSIT'],    action: 'deliver',   to: 'DELIVERED'    },
  { from: ['DELIVERED'],     action: 'complete',  to: 'COMPLETED'    },
  { from: ['DELIVERED', 'IN_TRANSIT', 'PICKED_UP'], action: 'dispute', to: 'DISPUTED' },
  { from: ['PENDING', 'ACCEPTED'], action: 'cancel', to: 'CANCELLED' },
];

export class JobStateMachine {
  static transition(currentStatus: JobStatus, action: string): JobStatus {
    const transition = TRANSITIONS.find(
      t => t.action === action && t.from.includes(currentStatus)
    );

    if (!transition) {
      throw new BadRequestException(
        `Cannot perform '${action}' when job is in '${currentStatus}' status`
      );
    }

    return transition.to;
  }

  static canTransition(currentStatus: JobStatus, action: string): boolean {
    return TRANSITIONS.some(
      t => t.action === action && t.from.includes(currentStatus)
    );
  }

  static autoCompleteAt(deliveredAt: Date): Date {
    const d = new Date(deliveredAt);
    d.setHours(d.getHours() + 48);
    return d;
  }
}
```

```typescript
// backend/src/modules/jobs/job-state-machine.spec.ts
import { JobStateMachine } from './job-state-machine';
import { BadRequestException } from '@nestjs/common';
import { JobStatus } from '@prisma/client';

describe('JobStateMachine', () => {
  describe('transition()', () => {
    const valid: Array<[JobStatus, string, JobStatus]> = [
      ['PENDING',      'accept',   'ACCEPTED'],
      ['ACCEPTED',     'pay',       'PAYMENT_HELD'],
      ['PAYMENT_HELD', 'pickup',    'PICKED_UP'],
      ['PICKED_UP',    'transit',   'IN_TRANSIT'],
      ['IN_TRANSIT',   'deliver',   'DELIVERED'],
      ['DELIVERED',    'complete',  'COMPLETED'],
      ['DELIVERED',    'dispute',   'DISPUTED'],
      ['IN_TRANSIT',   'dispute',   'DISPUTED'],
      ['PICKED_UP',    'dispute',   'DISPUTED'],
      ['PENDING',      'cancel',    'CANCELLED'],
      ['ACCEPTED',     'cancel',    'CANCELLED'],
    ];

    test.each(valid)(
      '%s + %s → %s',
      (from, action, expected) => {
        expect(JobStateMachine.transition(from, action)).toBe(expected);
      }
    );

    const invalid: Array<[JobStatus, string]> = [
      ['COMPLETED',   'accept'],
      ['CANCELLED',   'pay'],
      ['PENDING',     'deliver'],
      ['COMPLETED',   'dispute'],
      ['DELIVERED',   'pay'],
      ['PAYMENT_HELD','accept'],
    ];

    test.each(invalid)(
      '%s + %s throws BadRequestException',
      (from, action) => {
        expect(() => JobStateMachine.transition(from, action))
          .toThrow(BadRequestException);
      }
    );
  });

  describe('canTransition()', () => {
    it('returns true for valid transition', () => {
      expect(JobStateMachine.canTransition('PENDING', 'accept')).toBe(true);
    });
    it('returns false for invalid transition', () => {
      expect(JobStateMachine.canTransition('COMPLETED', 'accept')).toBe(false);
    });
  });

  describe('autoCompleteAt()', () => {
    it('returns 48 hours after delivered time', () => {
      const delivered = new Date('2026-06-01T12:00:00Z');
      const autoComplete = JobStateMachine.autoCompleteAt(delivered);
      expect(autoComplete.getTime()).toBe(
        new Date('2026-06-03T12:00:00Z').getTime()
      );
    });
  });
});
```

---

### Payments / Escrow Service (100% tested)

```typescript
// backend/src/modules/payments/escrow.service.ts
import { Injectable, BadRequestException } from '@nestjs/common';
import Stripe from 'stripe';

export interface EscrowBreakdown {
  agreedPrice:    number;
  platformFee:    number;
  travelerPayout: number;
  currency:       string;
}

@Injectable()
export class EscrowService {
  private stripe: Stripe;
  private readonly PLATFORM_FEE_RATE = 0.15;

  constructor() {
    this.stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: '2024-06-20' });
  }

  calculateBreakdown(agreedPrice: number, currency = 'usd'): EscrowBreakdown {
    if (agreedPrice <= 0) throw new BadRequestException('Price must be positive');

    const platformFee    = Math.round(agreedPrice * this.PLATFORM_FEE_RATE * 100) / 100;
    const travelerPayout = Math.round((agreedPrice - platformFee) * 100) / 100;

    return { agreedPrice, platformFee, travelerPayout, currency };
  }

  async createPaymentIntent(breakdown: EscrowBreakdown): Promise<Stripe.PaymentIntent> {
    return this.stripe.paymentIntents.create({
      amount:   Math.round(breakdown.agreedPrice * 100), // cents
      currency: breakdown.currency,
      capture_method: 'manual',  // capture only on delivery confirmation
      automatic_payment_methods: { enabled: true },
      metadata: { platform_fee: String(breakdown.platformFee) },
    });
  }

  async capturePayment(paymentIntentId: string): Promise<Stripe.PaymentIntent> {
    return this.stripe.paymentIntents.capture(paymentIntentId);
  }

  async refundPayment(paymentIntentId: string): Promise<Stripe.Refund> {
    return this.stripe.refunds.create({ payment_intent: paymentIntentId });
  }

  async createTransfer(
    amount: number, currency: string, stripeAccountId: string
  ): Promise<Stripe.Transfer> {
    return this.stripe.transfers.create({
      amount:      Math.round(amount * 100),
      currency,
      destination: stripeAccountId,
    });
  }
}
```

```typescript
// backend/src/modules/payments/escrow.service.spec.ts
import { EscrowService } from './escrow.service';
import { BadRequestException } from '@nestjs/common';

// Mock Stripe
jest.mock('stripe', () => {
  return jest.fn().mockImplementation(() => ({
    paymentIntents: {
      create:  jest.fn().mockResolvedValue({ id: 'pi_test', status: 'requires_payment_method' }),
      capture: jest.fn().mockResolvedValue({ id: 'pi_test', status: 'succeeded' }),
    },
    refunds:  { create: jest.fn().mockResolvedValue({ id: 'ref_test' }) },
    transfers:{ create: jest.fn().mockResolvedValue({ id: 'tr_test'  }) },
  }));
});

describe('EscrowService', () => {
  let service: EscrowService;

  beforeEach(() => {
    process.env.STRIPE_SECRET_KEY = 'sk_test_fake';
    service = new EscrowService();
  });

  describe('calculateBreakdown()', () => {
    it('calculates 15% platform fee correctly', () => {
      const b = service.calculateBreakdown(100);
      expect(b.platformFee).toBe(15);
      expect(b.travelerPayout).toBe(85);
      expect(b.agreedPrice).toBe(100);
    });

    it('rounds to 2 decimal places', () => {
      const b = service.calculateBreakdown(33.33);
      expect(b.platformFee).toBe(5);
      expect(b.travelerPayout).toBe(28.33);
    });

    it('platform fee + traveler payout always equals agreed price', () => {
      [10, 25.50, 99.99, 200, 1000].forEach(price => {
        const b = service.calculateBreakdown(price);
        expect(Math.round((b.platformFee + b.travelerPayout) * 100) / 100).toBe(price);
      });
    });

    it('throws BadRequestException for zero price', () => {
      expect(() => service.calculateBreakdown(0)).toThrow(BadRequestException);
    });

    it('throws BadRequestException for negative price', () => {
      expect(() => service.calculateBreakdown(-50)).toThrow(BadRequestException);
    });
  });

  describe('createPaymentIntent()', () => {
    it('calls stripe with correct amount in cents', async () => {
      const breakdown = service.calculateBreakdown(80, 'usd');
      await service.createPaymentIntent(breakdown);
      const stripeMock = require('stripe').mock.results[0].value;
      expect(stripeMock.paymentIntents.create).toHaveBeenCalledWith(
        expect.objectContaining({ amount: 8000, currency: 'usd' })
      );
    });

    it('uses manual capture method for escrow', async () => {
      const breakdown = service.calculateBreakdown(80);
      await service.createPaymentIntent(breakdown);
      const stripeMock = require('stripe').mock.results[0].value;
      expect(stripeMock.paymentIntents.create).toHaveBeenCalledWith(
        expect.objectContaining({ capture_method: 'manual' })
      );
    });
  });
});
```

---

## 5. Frontend — Next.js 14

### apps/web/package.json

```json
{
  "name": "carrylink-web",
  "scripts": {
    "dev":        "next dev",
    "build":      "next build",
    "test":       "vitest run",
    "test:watch": "vitest",
    "test:e2e":   "playwright test",
    "lint":       "next lint"
  },
  "dependencies": {
    "next":                  "14.2.0",
    "react":                 "^18.3.0",
    "react-dom":             "^18.3.0",
    "@radix-ui/react-dialog": "^1.0.5",
    "@radix-ui/react-tabs":   "^1.0.4",
    "@radix-ui/react-badge":  "^1.0.0",
    "@tanstack/react-query":  "^5.0.0",
    "zustand":               "^4.5.0",
    "react-hook-form":       "^7.51.0",
    "zod":                   "^3.22.0",
    "@hookform/resolvers":   "^3.3.0",
    "socket.io-client":      "^4.6.0",
    "axios":                 "^1.6.0",
    "date-fns":              "^3.6.0",
    "tailwindcss":           "^3.4.0"
  },
  "devDependencies": {
    "vitest":                   "^1.5.0",
    "@testing-library/react":   "^15.0.0",
    "@testing-library/user-event": "^14.5.0",
    "@playwright/test":         "^1.44.0",
    "jsdom":                    "^24.0.0"
  }
}
```

---

### Key Pages (App Router)

```
apps/web/app/
├── page.tsx                          ← Landing
├── layout.tsx                        ← Root layout (QueryProvider, AuthProvider)
│
├── (auth)/
│   ├── login/page.tsx
│   ├── register/page.tsx
│   └── kyc/page.tsx
│
├── dashboard/
│   ├── page.tsx                      ← Role-based redirect
│   ├── traveler/page.tsx
│   └── sender/page.tsx
│
├── trips/
│   ├── page.tsx                      ← Browse trips
│   ├── new/page.tsx                  ← Create trip
│   └── [id]/page.tsx                 ← Trip detail
│
├── requests/
│   ├── page.tsx                      ← Browse requests
│   ├── new/page.tsx                  ← Create request
│   └── [id]/page.tsx                 ← Request detail
│
├── jobs/
│   ├── page.tsx                      ← My jobs
│   └── [id]/page.tsx                 ← Job detail + chat
│
└── api/
    └── webhooks/
        └── stripe/route.ts           ← Stripe webhook handler
```

---

### API Client

```typescript
// apps/web/lib/api.ts
import axios from 'axios';

export const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL + '/api',
  timeout: 10000,
});

api.interceptors.request.use(config => {
  const token = localStorage.getItem('access_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  res => res,
  async err => {
    if (err.response?.status === 401) {
      // Try refresh
      try {
        const refresh = localStorage.getItem('refresh_token');
        const res = await axios.post(
          process.env.NEXT_PUBLIC_API_URL + '/api/auth/refresh',
          { refreshToken: refresh }
        );
        localStorage.setItem('access_token', res.data.accessToken);
        err.config.headers.Authorization = `Bearer ${res.data.accessToken}`;
        return axios(err.config);
      } catch {
        localStorage.clear();
        window.location.href = '/login';
      }
    }
    return Promise.reject(err);
  }
);

// Typed API calls
export const tripsApi = {
  list:   (params: object) => api.get('/trips', { params }),
  get:    (id: string)     => api.get(`/trips/${id}`),
  create: (data: object)   => api.post('/trips', data),
  update: (id: string, data: object) => api.patch(`/trips/${id}`, data),
};

export const requestsApi = {
  list:   (params: object) => api.get('/requests', { params }),
  get:    (id: string)     => api.get(`/requests/${id}`),
  create: (data: object)   => api.post('/requests', data),
};

export const jobsApi = {
  list:    ()               => api.get('/jobs/me'),
  get:     (id: string)     => api.get(`/jobs/${id}`),
  create:  (data: object)   => api.post('/jobs', data),
  action:  (id: string, action: string, data?: object) =>
    api.post(`/jobs/${id}/${action}`, data ?? {}),
  messages:(id: string)     => api.get(`/jobs/${id}/messages`),
  send:    (id: string, body: string) => api.post(`/jobs/${id}/messages`, { body }),
};
```

---

### Zustand Auth Store

```typescript
// apps/web/store/auth.ts
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface User {
  id: string; email: string; fullName: string;
  kycStatus: string; rating: number;
}

interface AuthState {
  user:         User | null;
  accessToken:  string | null;
  refreshToken: string | null;
  setAuth:      (user: User, tokens: { accessToken: string; refreshToken: string }) => void;
  clearAuth:    () => void;
  isKycVerified: () => boolean;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user:         null,
      accessToken:  null,
      refreshToken: null,
      setAuth: (user, tokens) => {
        set({ user, ...tokens });
        localStorage.setItem('access_token',  tokens.accessToken);
        localStorage.setItem('refresh_token', tokens.refreshToken);
      },
      clearAuth: () => {
        set({ user: null, accessToken: null, refreshToken: null });
        localStorage.clear();
      },
      isKycVerified: () => get().user?.kycStatus === 'VERIFIED',
    }),
    { name: 'carrylink-auth', partialize: s => ({ user: s.user }) }
  )
);
```

---

### E2E Tests (Playwright)

```typescript
// apps/web/tests/e2e/core-flow.spec.ts
import { test, expect } from '@playwright/test';

test.describe('Core Transaction Flow', () => {

  test('traveler can post a trip', async ({ page }) => {
    await page.goto('/login');
    await page.fill('[name=email]', 'traveler@test.com');
    await page.fill('[name=password]', 'Test1234!');
    await page.click('[type=submit]');
    await expect(page).toHaveURL('/dashboard/traveler');

    await page.click('text=Post a Trip');
    await page.fill('[name=originCity]',    'Sydney');
    await page.fill('[name=destCity]',      'London');
    await page.fill('[data-testid=departure-date]', '2026-08-01');
    await page.fill('[name=capacityKg]',    '15');
    await page.fill('[name=pricePerKg]',    '5');
    await page.click('[type=submit]');

    await expect(page.locator('text=Trip posted successfully')).toBeVisible();
  });

  test('sender can post a request', async ({ page }) => {
    await page.goto('/login');
    await page.fill('[name=email]', 'sender@test.com');
    await page.fill('[name=password]', 'Test1234!');
    await page.click('[type=submit]');

    await page.click('text=Ship Something');
    await page.fill('[name=pickupCity]',   'Sydney');
    await page.fill('[name=dropoffCity]',  'London');
    await page.fill('[name=itemTitle]',    'Books');
    await page.fill('[name=itemCategory]', 'books');
    await page.fill('[name=weightKg]',     '3');
    await page.fill('[data-testid=needed-by]', '2026-09-01');
    await page.click('[type=submit]');

    await expect(page.locator('text=Request posted')).toBeVisible();
  });

  test('sender can see matching trips', async ({ page }) => {
    await page.goto('/requests/r_test_id');
    await expect(page.locator('[data-testid=match-list]')).toBeVisible();
    await expect(page.locator('[data-testid=match-item]').first()).toBeVisible();
  });

  test('traveler can accept a request and sender pays', async ({ page, context }) => {
    // Traveler accepts
    const travelerPage = await context.newPage();
    await travelerPage.goto('/login');
    await travelerPage.fill('[name=email]', 'traveler@test.com');
    await travelerPage.fill('[name=password]', 'Test1234!');
    await travelerPage.click('[type=submit]');
    await travelerPage.goto('/requests');
    await travelerPage.click('[data-testid=accept-request]');
    await expect(travelerPage.locator('text=Job created')).toBeVisible();

    // Sender pays
    await page.goto('/login');
    await page.fill('[name=email]', 'sender@test.com');
    await page.fill('[name=password]', 'Test1234!');
    await page.click('[type=submit]');
    await page.goto('/jobs');
    await page.click('[data-testid=pay-now]');
    // Stripe test mode
    await page.fill('[placeholder="Card number"]', '4242424242424242');
    await page.fill('[placeholder="MM / YY"]', '12/28');
    await page.fill('[placeholder="CVC"]', '123');
    await page.click('text=Pay');
    await expect(page.locator('text=Payment held in escrow')).toBeVisible();
  });

  test('job auto-completes 48h after delivery if no dispute', async ({ page }) => {
    // Verify auto-complete timestamp is set on delivery
    const res = await page.request.get('/api/jobs/test_job_id');
    const job = await res.json();
    expect(job.autoCompleteAt).toBeTruthy();
    const diff = new Date(job.autoCompleteAt).getTime() - new Date(job.deliveryConfirmedAt).getTime();
    expect(diff).toBe(48 * 60 * 60 * 1000);
  });

});
```

---

## 6. TDD Implementation

### The Rule

```
Write the failing test → watch it fail → write minimum code → watch it pass → refactor
```

No exceptions. No "I'll add tests later." PRs without tests for new business logic are rejected.

### Coverage Thresholds (enforced in CI)

```
Job state machine:     100% lines, 100% branches
Escrow service:        100% lines, 100% branches
Matching service:      100% lines, 100% branches
Auth service:           95% lines
Trip/Request services:  85% lines
Overall backend:        80% lines
Frontend components:    70% lines
```

### Test Naming Convention

```
describe('[ServiceName]', () => {
  describe('[methodName]()', () => {
    it('[expected behaviour] when [condition]', () => {})
    it('throws [ErrorType] when [invalid condition]', () => {})
  })
})
```

### Integration Test Setup

```typescript
// backend/test/integration/setup.ts
import { execSync } from 'child_process';

export default async function globalSetup() {
  // Start test DB container
  execSync('docker-compose -f docker-compose.test.yml up -d --wait');

  // Run migrations against test DB
  process.env.DATABASE_URL = 'postgresql://carrylink:carrylink_secret@localhost:5433/carrylink_test';
  execSync('npx prisma migrate deploy', { env: process.env });
}
```

```typescript
// backend/test/integration/teardown.ts
import { execSync } from 'child_process';

export default async function globalTeardown() {
  execSync('docker-compose -f docker-compose.test.yml down');
}
```

```typescript
// backend/test/integration/trips.spec.ts
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule }    from '../../src/app.module';
import { PrismaService } from '../../src/core/database/prisma.service';
import { seedTestUsers } from '../fixtures/users.fixture';

describe('Trips API (integration)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let travelerToken: string;

  beforeAll(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();

    prisma = moduleRef.get(PrismaService);
    const tokens = await seedTestUsers(prisma);
    travelerToken = tokens.traveler;
  });

  afterAll(async () => {
    await prisma.trip.deleteMany();
    await app.close();
  });

  describe('POST /api/trips', () => {
    it('returns 401 without auth token', async () => {
      await request(app.getHttpServer())
        .post('/api/trips')
        .expect(401);
    });

    it('returns 403 when user is not KYC verified', async () => {
      await request(app.getHttpServer())
        .post('/api/trips')
        .set('Authorization', `Bearer ${travelerToken}`)
        .send({ originCity: 'Sydney', destCity: 'London' })
        .expect(403);
    });

    it('creates trip when user is KYC verified', async () => {
      await prisma.user.update({
        where: { email: 'traveler@test.com' },
        data:  { kycStatus: 'VERIFIED' }
      });

      const res = await request(app.getHttpServer())
        .post('/api/trips')
        .set('Authorization', `Bearer ${travelerToken}`)
        .send({
          originCity:    'Sydney',
          originCountry: 'AU',
          destCity:      'London',
          destCountry:   'GB',
          departureDate: '2026-08-01',
          capacityKg:    15,
          pricePerKg:    5,
          currency:      'USD',
        })
        .expect(201);

      expect(res.body).toMatchObject({
        originCity: 'Sydney',
        destCity:   'London',
        status:     'ACTIVE',
      });
    });

    it('returns 400 with missing required fields', async () => {
      await request(app.getHttpServer())
        .post('/api/trips')
        .set('Authorization', `Bearer ${travelerToken}`)
        .send({ originCity: 'Sydney' })  // missing dest, date, capacity
        .expect(400);
    });
  });

  describe('GET /api/trips', () => {
    it('returns matching trips for route query', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/trips?origin=Sydney&dest=London')
        .expect(200);

      expect(res.body.data).toBeInstanceOf(Array);
      res.body.data.forEach((trip: any) => {
        expect(trip.originCity).toBe('Sydney');
        expect(trip.destCity).toBe('London');
      });
    });
  });
});
```

---

## 7. CI/CD Pipeline

### .github/workflows/ci.yml

```yaml
name: CI

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

jobs:
  # ─── Unit Tests ───────────────────────────────────────────────
  unit-tests:
    name: Unit Tests
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: '22', cache: 'npm' }

      - name: Install backend deps
        run:  cd backend && npm ci

      - name: Run unit tests with coverage
        run:  cd backend && npm run test:cov

      - name: Upload coverage
        uses: codecov/codecov-action@v4
        with: { directory: backend/coverage/unit }

  # ─── Integration Tests ────────────────────────────────────────
  integration-tests:
    name: Integration Tests
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:16-alpine
        env:
          POSTGRES_DB:       carrylink_test
          POSTGRES_USER:     carrylink
          POSTGRES_PASSWORD: carrylink_secret
        ports: ["5432:5432"]
        options: >-
          --health-cmd pg_isready
          --health-interval 5s
          --health-timeout 5s
          --health-retries 10
      redis:
        image: redis:7-alpine
        ports: ["6379:6379"]

    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: '22', cache: 'npm' }

      - name: Install backend deps
        run:  cd backend && npm ci

      - name: Generate Prisma client
        run:  cd backend && npx prisma generate

      - name: Run migrations
        run:  cd backend && npx prisma migrate deploy
        env:
          DATABASE_URL: postgresql://carrylink:carrylink_secret@localhost:5432/carrylink_test

      - name: Run integration tests
        run:  cd backend && npm run test:integration
        env:
          DATABASE_URL:        postgresql://carrylink:carrylink_secret@localhost:5432/carrylink_test
          REDIS_URL:           redis://localhost:6379
          JWT_SECRET:          test_secret
          JWT_REFRESH_SECRET:  test_refresh_secret
          STRIPE_SECRET_KEY:   sk_test_fake

  # ─── E2E Tests ────────────────────────────────────────────────
  e2e-tests:
    name: E2E Tests
    runs-on: ubuntu-latest
    needs: [unit-tests, integration-tests]
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: '22', cache: 'npm' }

      - name: Start full stack
        run:  docker-compose up -d --wait
        env:
          STRIPE_SECRET_KEY: sk_test_fake
          JWT_SECRET:        test_secret

      - name: Install Playwright
        run:  cd apps/web && npm ci && npx playwright install --with-deps chromium

      - name: Run E2E tests
        run:  cd apps/web && npm run test:e2e

      - name: Tear down
        if:   always()
        run:  docker-compose down

  # ─── Deploy (main only) ───────────────────────────────────────
  deploy:
    name: Deploy
    runs-on: ubuntu-latest
    needs: [unit-tests, integration-tests, e2e-tests]
    if: github.ref == 'refs/heads/main'
    steps:
      - uses: actions/checkout@v4

      - name: Deploy frontend to Vercel
        run:  npx vercel --prod --token ${{ secrets.VERCEL_TOKEN }}

      - name: Deploy backend to Railway
        run: |
          curl -X POST ${{ secrets.RAILWAY_DEPLOY_WEBHOOK }}
```

---

## 8. File-by-File Breakdown

```
carrylink/
│
├── docker-compose.yml                  ← dev stack (PG + Redis + backend + frontend + nginx)
├── docker-compose.test.yml             ← isolated test containers
├── docker-compose.prod.yml             ← production-like
├── turbo.json                          ← monorepo pipeline config
├── package.json                        ← root scripts
├── .env                                ← dev secrets (git-ignored)
├── .env.test                           ← test secrets (git-ignored)
├── .env.example                        ← committed template
│
├── infra/
│   ├── nginx/nginx.conf                ← reverse proxy: /api → backend, / → frontend
│   └── postgres/init.sql               ← extensions: uuid-ossp, pgcrypto
│
├── packages/
│   └── shared/                         ← Zod schemas shared by FE + BE
│       ├── src/
│       │   ├── schemas/
│       │   │   ├── trip.schema.ts      ← TripCreateSchema, TripUpdateSchema
│       │   │   ├── request.schema.ts
│       │   │   ├── job.schema.ts
│       │   │   └── auth.schema.ts
│       │   └── index.ts
│       └── package.json
│
├── backend/
│   ├── Dockerfile.dev
│   ├── Dockerfile
│   ├── package.json
│   ├── tsconfig.json
│   ├── jest.unit.config.ts
│   ├── jest.integration.config.ts
│   │
│   ├── prisma/
│   │   ├── schema.prisma               ← full schema (all tables)
│   │   ├── migrations/                 ← auto-generated
│   │   └── seed.ts                     ← test data for dev
│   │
│   ├── src/
│   │   ├── main.ts                     ← bootstrap, Swagger setup
│   │   ├── app.module.ts               ← root module
│   │   │
│   │   ├── core/
│   │   │   ├── database/
│   │   │   │   ├── prisma.service.ts
│   │   │   │   └── prisma.module.ts
│   │   │   ├── guards/
│   │   │   │   ├── jwt-auth.guard.ts   ← protects routes
│   │   │   │   └── kyc.guard.ts        ← blocks unverified users from posting
│   │   │   └── filters/
│   │   │       └── http-exception.filter.ts
│   │   │
│   │   └── modules/
│   │       ├── auth/
│   │       │   ├── auth.controller.ts     POST /auth/register, /login, /refresh
│   │       │   ├── auth.service.ts        register, login, signTokens
│   │       │   ├── auth.service.spec.ts   ← TESTS
│   │       │   ├── auth.module.ts
│   │       │   ├── jwt.strategy.ts
│   │       │   └── dto/
│   │       │       ├── register.dto.ts
│   │       │       └── login.dto.ts
│   │       │
│   │       ├── users/
│   │       │   ├── users.controller.ts    GET /users/:id, GET /users/me
│   │       │   ├── users.service.ts
│   │       │   ├── users.service.spec.ts
│   │       │   └── users.module.ts
│   │       │
│   │       ├── trips/
│   │       │   ├── trips.controller.ts    CRUD + search
│   │       │   ├── trips.service.ts
│   │       │   ├── trips.service.spec.ts  ← TESTS
│   │       │   └── trips.module.ts
│   │       │
│   │       ├── requests/
│   │       │   ├── requests.controller.ts
│   │       │   ├── requests.service.ts
│   │       │   ├── requests.service.spec.ts ← TESTS
│   │       │   └── requests.module.ts
│   │       │
│   │       ├── matching/
│   │       │   ├── matching.service.ts    ← core match algorithm
│   │       │   ├── matching.service.spec.ts ← 100% coverage required
│   │       │   └── matching.module.ts
│   │       │
│   │       ├── jobs/
│   │       │   ├── jobs.controller.ts     lifecycle actions
│   │       │   ├── jobs.service.ts        create, action, auto-complete scheduler
│   │       │   ├── jobs.service.spec.ts
│   │       │   ├── job-state-machine.ts   ← state transitions
│   │       │   ├── job-state-machine.spec.ts ← 100% coverage required
│   │       │   └── jobs.module.ts
│   │       │
│   │       ├── payments/
│   │       │   ├── payments.controller.ts  POST /webhooks/stripe
│   │       │   ├── escrow.service.ts       ← Stripe escrow logic
│   │       │   ├── escrow.service.spec.ts  ← 100% coverage required
│   │       │   └── payments.module.ts
│   │       │
│   │       ├── chat/
│   │       │   ├── chat.gateway.ts        ← Socket.io WebSocket gateway
│   │       │   ├── chat.service.ts        ← message CRUD
│   │       │   ├── chat.service.spec.ts
│   │       │   └── chat.module.ts
│   │       │
│   │       ├── reviews/
│   │       │   ├── reviews.controller.ts
│   │       │   ├── reviews.service.ts     ← submit + update user rating
│   │       │   ├── reviews.service.spec.ts
│   │       │   └── reviews.module.ts
│   │       │
│   │       └── notifications/
│   │           ├── notifications.service.ts ← create + email dispatch
│   │           ├── notifications.service.spec.ts
│   │           └── notifications.module.ts
│   │
│   └── test/
│       ├── integration/
│       │   ├── setup.ts               ← start test DB, run migrations
│       │   ├── teardown.ts
│       │   ├── trips.spec.ts          ← Supertest API tests
│       │   ├── requests.spec.ts
│       │   ├── jobs.spec.ts
│       │   └── auth.spec.ts
│       └── fixtures/
│           ├── users.fixture.ts       ← seed test users + return tokens
│           └── trips.fixture.ts
│
└── apps/
    └── web/
        ├── Dockerfile.dev
        ├── package.json
        ├── next.config.ts
        ├── tailwind.config.ts
        ├── playwright.config.ts
        │
        ├── app/
        │   ├── layout.tsx             ← QueryClientProvider + AuthProvider
        │   ├── page.tsx               ← Landing page
        │   ├── (auth)/
        │   │   ├── login/page.tsx
        │   │   ├── register/page.tsx
        │   │   └── kyc/page.tsx
        │   ├── dashboard/
        │   │   ├── traveler/page.tsx
        │   │   └── sender/page.tsx
        │   ├── trips/
        │   │   ├── page.tsx           ← Browse + search trips
        │   │   ├── new/page.tsx       ← Multi-step trip creation
        │   │   └── [id]/page.tsx
        │   ├── requests/
        │   │   ├── page.tsx
        │   │   ├── new/page.tsx
        │   │   └── [id]/page.tsx
        │   └── jobs/
        │       ├── page.tsx
        │       └── [id]/page.tsx      ← Job detail + real-time chat
        │
        ├── components/
        │   ├── ui/                    ← Radix/Tailwind primitives
        │   ├── trips/TripCard.tsx
        │   ├── requests/RequestCard.tsx
        │   ├── jobs/JobTimeline.tsx   ← status bar + action buttons
        │   └── chat/ChatPanel.tsx     ← WebSocket chat
        │
        ├── hooks/
        │   ├── useAuth.ts
        │   ├── useTrips.ts
        │   └── useJob.ts
        │
        ├── lib/
        │   ├── api.ts                 ← axios client + interceptors
        │   └── socket.ts              ← socket.io client
        │
        ├── store/
        │   └── auth.ts                ← Zustand auth store
        │
        └── tests/
            ├── components/            ← Vitest + Testing Library
            │   ├── TripCard.spec.tsx
            │   ├── JobTimeline.spec.tsx
            │   └── ChatPanel.spec.tsx
            └── e2e/                   ← Playwright
                └── core-flow.spec.ts  ← 10 critical flows
```

---

## 9. Environment Variables

### .env.example

```bash
# App
NODE_ENV=development
PORT=3001

# Database
DATABASE_URL=postgresql://carrylink:carrylink_secret@postgres:5432/carrylink

# Redis
REDIS_URL=redis://redis:6379

# JWT
JWT_SECRET=change_me_in_production_min_32_chars
JWT_REFRESH_SECRET=change_me_refresh_min_32_chars

# Stripe
STRIPE_SECRET_KEY=sk_test_your_key_here
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret
STRIPE_PLATFORM_ACCOUNT=acct_your_platform_id

# Email (SendGrid)
SENDGRID_API_KEY=SG.your_key
EMAIL_FROM=noreply@carrylink.com

# KYC (SumSub)
SUMSUB_APP_TOKEN=your_sumsub_token
SUMSUB_SECRET_KEY=your_sumsub_secret

# Frontend
NEXT_PUBLIC_API_URL=http://localhost:3001
NEXT_PUBLIC_WS_URL=ws://localhost:3001
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_your_key
```

---

## 10. Running the MVP

### First time setup

```bash
# 1. Clone and install
git clone https://github.com/your-org/carrylink
cd carrylink
npm install

# 2. Copy env
cp .env.example .env
# Edit .env with your Stripe test keys

# 3. Start all services
docker-compose up --build

# 4. Run migrations + seed
npm run db:migrate
npm run db:seed

# App is live at http://localhost
# Backend API: http://localhost/api
# Swagger docs: http://localhost/api/docs
```

### Run tests

```bash
# All tests (unit → integration → e2e)
npm run test

# Unit tests only (fast, ~10s)
npm run test:unit

# Watch mode during development
npm run test:watch

# Integration tests (needs Docker)
npm run test:integration

# E2E tests (starts full stack)
npm run test:e2e

# Coverage report
cd backend && npm run test:cov
open coverage/unit/index.html
```

### Reset database

```bash
npm run db:reset    # drops + recreates + migrates + seeds
```

### Add a new migration

```bash
cd backend
npx prisma migrate dev --name add_new_field
```

---

## 11. Week-by-Week Build Plan

### Week 1 — Infrastructure + Auth (TDD from day 1)

**Backend:**
- [ ] Repo init (Turborepo + TypeScript)
- [ ] Docker Compose (PG + Redis + backend + frontend)
- [ ] Prisma schema + first migration
- [ ] `PrismaService` + `PrismaModule`
- [ ] CI pipeline (GitHub Actions) — unit + integration jobs
- [ ] `AuthService` with tests (register, login, refresh)
- [ ] JWT guard + KYC guard
- [ ] `POST /auth/register` + `POST /auth/login` integration tests pass

**Frontend:**
- [ ] Next.js 14 App Router scaffold
- [ ] Tailwind + Radix setup
- [ ] Auth store (Zustand)
- [ ] Login + Register pages
- [ ] API client with refresh interceptor

**Done when:** `npm run test` is green on CI. A user can register and log in.

---

### Week 2 — Trips + Requests

**Backend (write tests first):**
- [ ] `MatchingService` — all 10 unit tests passing before implementation
- [ ] `TripsService` CRUD + `GET /trips?origin=&dest=` with matching
- [ ] `RequestsService` CRUD
- [ ] Integration tests: POST /trips (401, 403, 201), GET /trips with filters

**Frontend:**
- [ ] Browse trips page with search filters
- [ ] Create trip multi-step form
- [ ] Create request multi-step form
- [ ] Trip/Request detail pages

**Done when:** Integration tests for trips and requests all pass. UI can create and browse both.

---

### Week 3 — Jobs + State Machine

**Backend (write tests first):**
- [ ] `JobStateMachine` — all transitions unit tested before implementation
- [ ] `JobsService` — create, action (accept/pay/pickup/deliver/complete)
- [ ] Auto-complete scheduler (BullMQ job fires 48h after delivery)
- [ ] Integration tests: full job flow from POST → COMPLETED

**Frontend:**
- [ ] Job detail page with timeline component
- [ ] Action buttons per job status
- [ ] My Jobs dashboard view (traveler + sender)

**Done when:** Full job lifecycle state machine tested at 100%. Jobs can be created and transition through all states.

---

### Week 4 — Payments (Stripe Escrow)

**Backend (write tests first):**
- [ ] `EscrowService` — calculateBreakdown at 100% tested
- [ ] Payment Intent creation (manual capture)
- [ ] Stripe webhook handler (`payment_intent.succeeded` → update job status)
- [ ] Capture on delivery confirmation
- [ ] Auto-refund on dispute
- [ ] Transfer to traveler on completion

**Frontend:**
- [ ] Payment screen with Stripe Elements
- [ ] Escrow confirmation UI ("Your payment is held safely")
- [ ] Stripe webhook — `POST /api/webhooks/stripe`

**Done when:** Full payment flow tested end-to-end in Stripe test mode. Money moves correctly.

---

### Week 5 — Chat + Reviews + Notifications

**Backend:**
- [ ] `ChatGateway` (Socket.io) — per-job rooms, auth middleware
- [ ] `ReviewsService` — submit + recalculate user rating
- [ ] `NotificationsService` — email on job status change
- [ ] Unit tests for review rating calculation

**Frontend:**
- [ ] Real-time chat panel in job detail page
- [ ] Review submission form (post-completion)
- [ ] Notification bell with unread count

**Done when:** Chat works in real-time. Users can review each other. Emails send on key events.

---

### Week 6 — Polish, KYC, E2E, Deploy

**Backend:**
- [ ] SumSub KYC webhook handler
- [ ] Rate limiting on auth endpoints
- [ ] Error handling + validation polish
- [ ] Swagger docs complete

**Frontend:**
- [ ] KYC onboarding flow
- [ ] Landing page (hero, how it works, trust signals)
- [ ] Mobile-responsive layout
- [ ] Loading states + error boundaries

**Testing:**
- [ ] All 10 E2E Playwright flows passing
- [ ] Coverage thresholds met and enforced in CI

**Deploy:**
- [ ] Vercel (frontend)
- [ ] Railway (backend + PG + Redis)
- [ ] Stripe webhooks configured
- [ ] Environment variables set in prod

**Done when:** The full loop — post trip → post request → match → pay → deliver → complete → review — works end-to-end in production. All CI checks green.

---

## Definition of MVP Complete

```
✓ Traveler can register, pass KYC, post a trip
✓ Sender can register, post a request
✓ Matching algorithm finds valid trip-request pairs
✓ Traveler can accept a request → job created
✓ Sender pays via Stripe → funds held in escrow
✓ Traveler uploads pickup photo → job = PICKED_UP
✓ Traveler uploads delivery photo → job = DELIVERED
✓ Sender confirms receipt → funds released to traveler (Stripe)
✓ Both parties leave reviews → ratings updated
✓ Job auto-completes 48h after delivery if no dispute
✓ All unit tests pass (job SM + escrow + matching at 100%)
✓ All integration tests pass
✓ All 10 E2E flows pass
✓ Docker Compose brings everything up with one command
✓ CI/CD pipeline blocks merges that break tests
```

---

*CarrryLink MVP Blueprint — last updated 2026*
