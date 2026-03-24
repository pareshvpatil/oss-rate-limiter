# Rate Limiter

A production-grade rate limiting service built with NestJS, Redis, and PostgreSQL. This service provides configurable, tenant-aware rate limiting with multiple algorithms, abuse detection, and burst capacity handling.

## Features

- **Multiple Rate Limiting Algorithms**
  - Token Bucket with burst capacity
  - Sliding Window

- **Tenant-Aware Configuration**
  - Per-tenant rate limit customization
  - Global defaults with tenant overrides
  - Real-time configuration updates via database

- **Advanced Capabilities**
  - Soft and hard throttling thresholds
  - Burst capacity with cooldown periods
  - Abuse detection event streaming
  - Fail-open/fail-closed modes for Redis outages
  - Configuration caching for performance

- **Production Ready**
  - Lua scripts for atomic Redis operations
  - PostgreSQL for persistent configuration
  - Middleware-based request interception
  - Comprehensive logging

## Prerequisites

- Node.js (see `.nvmrc` for version)
- PostgreSQL 12+
- Redis 6+

## Local Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy the example environment file and configure it:

```bash
cp .env.example .env
```

Edit `.env` with your local settings:

```env
app__port=3000
app__env=development

db__host=localhost
db__port=5432
db__username=postgres
db__password=password
db__database=rate_limiter

redis__host=localhost
redis__port=6379
```

### 3. Setup PostgreSQL

Create the database:

```bash
createdb rate_limiter
```

Or using `psql`:

```sql
CREATE DATABASE rate_limiter;
```

Run migrations to create tables (if applicable), then initialize with seed data:

```bash
npm run db:init
```

This script creates default rate limit configurations and a sample tenant.

### 4. Setup Redis

Start a local Redis instance:

```bash
redis-server
```

Or using Docker:

```bash
docker run -d -p 6379:6379 redis:latest
```

### 5. Build the Project

```bash
npm run clean:build
```

**Important:** Always run `npm run clean:build` between changes to ensure NestJS picks up the latest configs and Lua scripts.

## Running the Application

### Development Mode

```bash
npm run start:dev
```

### Production Mode

```bash
npm run clean:build
npm start
```

## API Usage

The rate limiter operates as middleware on all incoming requests. It checks rate limits based on tenant ID extracted from request headers.

Example request:

```bash
curl -H "X-Tenant-ID: 1001" http://localhost:3000/api/call?port=5000
```

Response includes rate limit headers:
- `X-RateLimit-Limit`
- `X-RateLimit-Remaining`
- `X-RateLimit-Reset`
- `X-RateLimit-Status` (ALLOWED, SOFT_THROTTLE, HARD_THROTTLE)

## Scripts

- `npm run clean:build` - Clean and rebuild (required after config/script changes)
- `npm run start` - Start production server
- `npm run start:dev` - Start development server with watch mode
- `npm run db:init` - Initialize database with seed data
- `npm test` - Run tests
- `npm run lint` - Lint code
- `npm run format` - Format code

## Project Structure

- `src/services/rate-limiter.service.ts` - Core rate limiting logic
- `src/redis/scripts/` - Lua scripts for atomic Redis operations
- `src/database/entities/` - Database models
- `src/gateway/` - Middleware for request interception
- `src/config/` - Configuration files
- `scripts/init-db.js` - Database initialization script
