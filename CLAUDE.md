# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**长者伴 (ElderlySupport)** — A smart elderly care service platform with health management, life stories, social circles, AI companionship, and life services.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | uni-app + Vue 3 + TypeScript + uView UI 2.0 |
| Backend | NestJS + TypeScript |
| ORM | Prisma (PostgreSQL) + Mongoose (MongoDB) |
| Databases | PostgreSQL (relational), MongoDB (documents), Redis (cache/queue) |
| Auth | JWT (passport-jwt) |
| Real-time | Socket.io |
| AI | 讯飞星火 (chat), 通义千问 (content), 科大讯飞 (speech) |
| Task Queue | Bull (Redis-based) |

## Architecture

### Backend (`backend/`)

NestJS API with global prefix `/api/v1`. Entry: `src/main.ts` — Swagger docs at `/api-docs`, global JWT guard, static file serving for `/uploads/`.

**Modules** (all under `src/modules/`):
- **auth** — JWT login/register, SMS verification, OAuth strategies
- **user** — User profiles, family relationships, settings
- **health** — Health records (blood pressure, blood sugar, weight), medicine management, reminders
- **story** — Life stories (MongoDB), comments, likes
- **social** — Interest groups, group posts, activities (PostgreSQL + MongoDB)
- **ai** — AI chat (讯飞星火), voice-to-text (科大讯飞), conversation history (MongoDB)
- **order** — Services, orders, payments, reviews
- **upload** — File/image/audio upload (qiniu cloud + local)

**Shared modules**: `src/common/guards/` (JWT guard), `src/common/decorators/` (`@CurrentUser`, `@Public`), `src/prisma/` (Prisma service).

**Database**: PostgreSQL (Prisma schema at `prisma/schema.prisma`) for relational data; MongoDB (Mongoose schemas) for stories, comments, conversations, notifications.

### Frontend (`frontend-elderly/`)

uni-app (Vue 3) targeting iOS/Android/微信小程序/H5.

**Tab pages** (defined in `src/pages.json`): 首页, 故事, 圈子, 健康, 我的

**API layer**: `src/common/api.js` — wrapper around `uni.request` with JWT token injection, auto-redirect on 401. Exports organized by domain (auth, story, ai, health, social, order, upload).

**Utilities**: `src/common/utils.js` — EventBus, OptimisticUpdateManager, refresh manager, date formatting, validation.

**State management**: Pinia (not yet heavily used based on current codebase).

## Common Commands

### Backend

```bash
cd backend
npm run start:dev      # Start dev server with hot-reload (port 3000)
npm run build          # Production build
npm run test           # Unit tests (Jest)
npm run test:e2e       # E2E tests
npm run test:cov       # Test coverage
npm run lint           # ESLint
npm run prisma:generate  # Generate Prisma client after schema changes
npm run prisma:migrate   # Run dev migrations
npm run prisma:studio    # Open Prisma Studio (DB GUI)
npm run prisma:seed      # Seed database
```

### Frontend

```bash
cd frontend-elderly
npm run dev:h5           # Run in browser (H5)
npm run dev:mp-weixin    # Run in WeChat dev tools
npm run dev:app-ios      # Run iOS app (Mac only)
npm run dev:app-android  # Run Android app
npm run build:h5         # Build for production H5
```

### Docker (full stack)

```bash
docker-compose up -d     # Start all services (postgres, mongo, redis, api)
```

## Key Conventions

- **API routes**: All backend routes are prefixed with `/api/v1` (set in `main.ts`)
- **Auth**: Global `JwtAuthGuard` — use `@Public()` decorator on public endpoints
- **Validation**: Global `ValidationPipe` with `transform: true, whitelist: true`
- **Optimistic updates**: The frontend uses `OptimisticUpdateManager` for optimistic UI updates with rollback on failure (`src/common/utils.js`)
- **Cross-page communication**: EventBus for pub/sub, RefreshManager for marking pages that need refresh on show
- **Git**: Conventional Commits (`feat:`, `fix:`, `docs:`, etc.)
- **Error handling**: Frontend API layer shows toast on error; backend uses NestJS validation pipes