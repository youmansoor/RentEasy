# RentEasy Backend — Setup Guide

## Prerequisites

- **Node.js**: v20+ (verified on v24.21.0)
- **npm**: v10+
- **MongoDB**: Local MongoDB server or MongoDB Atlas connection URI (for running the live server). Automated tests use `mongodb-memory-server` and require no external database process.

## Installation

```bash
cd Backend
npm install
```

## Environment Configuration

Copy `.env.example` to `.env` and configure:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/renteasy
JWT_SECRET=your_strong_random_secret_at_least_32_chars
JWT_EXPIRES_IN=7d
FRONTEND_WEB_URL=http://localhost:5173,http://localhost:3000
MAX_FILE_SIZE_MB=5
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=300
```

## Seeding Initial Platform Data

To create the initial Platform Super Admin and default SaaS plans (`Starter`, `Growth`, `Enterprise`):

```bash
npm run seed
```

Optional seed env vars:
- `SEED_PLATFORM_ADMIN_EMAIL` (default: `admin@renteasy.local`)
- `SEED_PLATFORM_ADMIN_PASSWORD` (default: `SuperAdmin@12345`)

## Running the Server

```bash
# Development (auto-reload)
npm run dev

# Production
npm start
```

Verify health endpoint:
```bash
GET http://localhost:5000/api/v1/health
```

## Running Automated Tests

```bash
npm test
```

This runs `node --test tests/*.test.js` against an in-memory MongoDB instance (`mongodb-memory-server`) and verifies health checks, multi-tenant onboarding, auth, RBAC, booking conflict prevention, subscription limits, and cross-tenant isolation.
