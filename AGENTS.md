# AGENTS.md – WaniConnect Development Guide for AI Agents

## Quick Overview
**WaniConnect** is a full-stack matrimony/astrological matching platform with a **React + Radix UI** frontend and **NestJS + Prisma** backend. It's organized as a monorepo with independent `src/` (frontend) and `backend/` directories.

## Architecture & Key Concepts

### Tech Stack Summary
- **Frontend**: React 18, React Router 7, Tailwind CSS, Radix UI components, i18next (i18n), Socket.IO (chat)
- **Backend**: NestJS 10, Prisma ORM, PostgreSQL, JWT auth, class-validator, AWS S3 (media), Resend (email)
- **Deployment**: Docker, docker-compose, Nginx (reverse proxy), PostgreSQL in container
- **Testing**: Jest (both frontend: react-scripts, backend: ts-jest)

### Project Structure
```
waniconnect/
├── src/                    # React frontend (create-react-app)
│   ├── app/               # Routes, main app layout
│   ├── services/          # API clients (profile, auth, chat, etc.)
│   ├── context/           # Auth, Theme, Presence state
│   ├── hooks/             # useAuth, useSignup, useRealtimeNotifications
│   ├── config/            # i18n, constants, API base URLs
│   └── [feature]/         # Feature components (auth, chat, dashboard, etc.)
├── backend/               # NestJS backend
│   ├── src/
│   │   ├── auth/          # JWT strategy, roles guards, login/signup
│   │   ├── profile/       # Profile CRUD, multi-step form (Steps 1–5)
│   │   ├── chat/          # Conversations, server-side AES-GCM encrypted messages
│   │   ├── kundali/       # Astrological matching engine
│   │   ├── [feature]/     # Interactions, notifications, search, etc.
│   │   ├── prisma/        # Prisma service (singleton)
│   │   └── main.ts        # NestJS bootstrapping, CORS, validation
│   ├── prisma/
│   │   ├── schema.prisma  # Full data model (13 enums, 30+ tables)
│   │   └── migrations/
│   └── scripts/           # DB export, staff user setup
└── infra/                 # Docker Compose, Nginx config, certs
```

### Core Data Model (Prisma Schema)
The system models a multi-profile matrimony platform:
- **User** (id, role, email, phone, passwordHash, relationships to profiles/invites/chats)
- **Profile** (belongs to creator or candidate, 5-step form progression: personal → cultural → physical → career → family)
- **ProfileInvite** (creator invites relatives/friends to fill profiles on their behalf)
- **ProfileInteraction** (INTEREST, LIKE, SHORTLIST, SKIP, DENY actions)
- **ChatConversation** + **ChatMessage** (server-side AES-256-GCM via ciphertext/iv/authTag; see `backend/docs/chat-security.md`)
- **KundaliMatch** (astrological compatibility scoring)
- **Notification**, **PushSubscription**, **ProfileBlock**, **ProfileReport**, **AdminAuditLog**

See `backend/prisma/schema.prisma` for full enums (Role, ProfileFor, InteractionType, ChatModerationState, etc.).

## Critical Development Workflows

### Frontend Development
```bash
cd waniconnect
npm install              # Install dependencies
npm start                # Start dev server (port 3000)
npm run build            # Production build → ./build/
npm test                 # React test runner
```

### Backend Development
```bash
cd waniconnect/backend
npm install
npm run start:dev        # Watch mode (reloads on file changes)
npm test                 # Run jest (tests in backend/test/)
npm run prisma:generate  # Regenerate Prisma client (after schema changes)
npm run prisma:migrate   # Create & apply new migrations
npm run db:export        # Snapshot database state to JSON
```

### Database Setup (Local)
1. Create `.env` in `backend/` (see `backend/.env.example` for required vars)
2. Start PostgreSQL (locally or with docker-compose)
3. Run `npm run prisma:migrate` to apply pending migrations
4. Seed data using `scripts/upsert-staff-user.cjs` if needed

### Production Deployment (Docker)
```bash
# Build React
npm run build

# Deploy via docker-compose
cd infra
docker compose up -d

# First-time DB setup
docker compose exec app npx prisma migrate deploy

# Health checks
curl http://localhost/health           # Nginx
curl http://localhost:4000/health      # Backend
```

## Key Patterns & Conventions

### Backend Module Structure
Each feature is a NestJS **Module** (e.g., `ProfileModule`, `ChatModule`):
```typescript
// backend/src/profile/profile.module.ts
@Module({
  imports: [PrismaModule],
  controllers: [ProfileController],
  providers: [ProfileService],
  exports: [ProfileService],  // Exportable to other modules
})
export class ProfileModule {}
```

**Standard File Layout**:
- `*.module.ts` – NestJS module (imports, controllers, providers)
- `*.controller.ts` – HTTP endpoints, decorator-driven (`@Get`, `@Patch`, `@UseGuards`)
- `*.service.ts` – Business logic, Prisma calls
- `dto/*.dto.ts` – Class-validator DTOs (e.g., Step1Dto, Step2Dto for profile form steps)

### Authorization Pattern
Uses **Roles-based Access Control (RBAC)**:
```typescript
// backend/src/auth/roles.enum.ts: ADMIN, STAFF, CREATOR, CANDIDATE
// backend/src/auth/roles.guard.ts: Enforces @Roles() decorator

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('profile')
export class ProfileController {
  @Patch('step1/:id')
  @Roles(Role.ADMIN, Role.STAFF, Role.CREATOR, Role.CANDIDATE)
  updateStep1(...) { }
}
```

### Frontend Authentication Flow
- **AuthContext** (`src/context/AuthContext.jsx`): Manages `token`, `user`, `profileId`
- **useAuth()** hook: Subscribe to auth state in components
- **Token storage**: localStorage (default) or sessionStorage (temp sessions)
- **Protected routes**: `<PrivateRoute>` wraps auth-required paths
- **Role-based routes**: `<AdminRoute>`, `<StaffRoute>` for staff/admin pages

### API Communication
- **Base URL**: `/api` (proxied to backend in production via Nginx)
- **Axios interceptor** (`src/services/api.js`): Auto-injects JWT token, handles 401 logout
- **Service modules**: `profileService.js`, `chatService.js`, `authService.js`, etc. wrap API calls
- **Socket.IO**: Used for real-time chat & presence (see `PresenceContext.jsx`)

### Frontend Form Pattern
Multi-step forms use an explicit step-by-step UI:
- **Signup.jsx**: Steps 1–5 (candidate info → personal → physical → career → family)
- **EditProfile.jsx**: Same 5-step flow for editing
- Each step has a separate **Step*N*Dto** on the backend for type-safe validation

### Styling Approach
- **Tailwind CSS** with CSS custom properties (theme injection via `tailwind.config.js`)
- **Dark mode**: `darkMode: 'class'` (toggle in `<ThemeContext>`)
- **Component library**: Radix UI (unstyled + headless, styled with Tailwind)
- **UI folder**: `src/app/components/ui/` contains re-usable styled components
- **CSS variables**: `--background`, `--foreground`, `--primary`, `--sidebar-*`, etc.

### Localization
- **i18next**: Configured in `src/config/i18n.js`
- **Locale files**: `src/locales/` (en.json, mr.json) + `shared/locales/`
- **Usage**: `useTranslation()` hook in React, `i18n.t('key')` in code

### Error Handling & Validation
- **Backend**: `class-validator` DTOs auto-validate request bodies
- **Env validation**: `backend/src/env.validation.ts` ensures all required vars exist at boot
- **Frontend**: Handled per-service (API errors logged to console/toast notifications)
- **Moderation & Auditing**: ChatModerationEvent, AdminAuditLog tables log sensitive actions

## Feature-Specific Notes

### Profile Management (Multi-Step Form)
- Step 1: Account details (name, email, phone, DOB, title)
- Step 2: Cultural & Kundali (community, gotra, birth details, manglik status)
- Step 3: Physical & Interests (height, diet, hobbies, cuisine, sports)
- Step 4: Employment (job, income, work city, student status)
- Step 5: Family (father, mother, grandparents, siblings)
- **Repeatable sections**: Education, Employment, Business, Income Sources, Siblings, Relatives, Addresses, Photos

### Chat & Notifications
- **At-rest encryption**: Messages stored as `ciphertext`, `iv`, `authTag` (AES-256-GCM on the server — not client E2E)
- **Encryption key**: Derived from `CHAT_ENCRYPTION_SECRET` env var (must differ from JWT_SECRET; see `backend/docs/chat-security.md`)
- **Moderation**: ChatModerationState (CLEAN, FLAGGED, HIDDEN, REVIEW_REQUIRED)
- **Unread tracking**: ChatParticipantState tracks `lastReadMessageId` and `unreadCount`
- **Push notifications**: PushSubscription table stores service-worker keys for Web Push

### Astrological Matching (Kundali)
- **Data model**: KundaliProfileData (astro JSON), KundaliMatch (compatibility score)
- **Astronomy library**: Uses astronomy-engine, swisseph-wasm for calculations
- **Test fixtures**: `backend/test/kundali-prokerala-sample.spec.ts` for rule validation
- **Mangal/Ashtakoot rules**: See `backend/test/mangal-rules.spec.ts`, `ashtakoot-rules.spec.ts`

### Admin & Staff Features
- **Admin role**: Full audit (AdminAuditLog), user/report management via `backend/src/admin/`
- **Staff role**: Report resolution, user support (see `backend/src/staff/`)
- **Separate login**: `/admin/login`, `/staff/login` pages

### Profile Sharing & Invites
- **Share**: Slug-based public link `/share/profile/:slug/:code`
- **Invite**: Creator invites relatives with token, relative accepts via OTP
- **ProfileInvite table**: Tracks status (PENDING, ACCEPTED, EXPIRED), token, OTP codes

## Environment Variables (Backend)

**Required** (will block startup):
- `DATABASE_URL` – PostgreSQL connection
- `JWT_SECRET` – JWT signing key (strong, unique)
- `RESEND_API_KEY` – Email delivery
- `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` – S3 file uploads
- `S3_BUCKET_NAME`, `S3_PUBLIC_BASE_URL` – S3 bucket config
- `CHAT_ENCRYPTION_SECRET` – Chat message encryption (must differ from JWT_SECRET)

**Optional**:
- `NODE_ENV` – 'development' or 'production'
- `PORT` – Backend port (default: 4000)
- `ALLOWED_ORIGINS`, `CLIENT_URL` – CORS whitelisting
- `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` – Docker Compose defaults

## Testing & Debugging

### Backend Tests
```bash
cd backend
npm test                     # Run all tests in test/
npm run test:watch          # Watch mode
```
Test files: `backend/test/**/*.spec.ts` (kundali rules, astro computations)

### Frontend Tests
```bash
npm test                     # React test runner (interactive)
```

### Common Issues & Fixes
1. **Prisma client out of sync**: `npm run prisma:generate`
2. **Migration pending**: `npm run prisma:migrate dev`
3. **Token expiry errors**: Check JWT_SECRET env var matches across runs
4. **CORS failures**: Verify ALLOWED_ORIGINS in backend/.env
5. **Chat encryption errors**: Ensure CHAT_ENCRYPTION_SECRET is set and consistent
6. **S3 upload failures**: Verify AWS credentials and bucket is readable/writable

## Useful Commands Reference

| Task | Command |
|------|---------|
| Frontend: start dev | `npm start` |
| Frontend: build | `npm run build` |
| Backend: start dev | `cd backend && npm run start:dev` |
| Backend: build | `cd backend && npm run build` |
| Prisma: create migration | `cd backend && npm run prisma:migrate` |
| Database: export snapshot | `cd backend && npm run db:export` |
| Deploy: Docker | `cd infra && docker compose up -d` |
| Deploy: Check health | `curl http://localhost/health` |
| Tests: Backend | `cd backend && npm test` |
| Tests: Frontend | `npm test` |
| Biodata: bulk QA | `cd backend && npm run biodata:qa` |
| Biodata: fixture regression | `cd backend && npm run test:biodata-fixtures` |

## Adding New Features: Checklist

When adding a new feature (e.g., "Reports"):

1. **Backend**:
   - Add table(s) to `backend/prisma/schema.prisma` (e.g., ProfileReport, enums)
   - Run `npm run prisma:migrate dev` to create migration
   - Create `backend/src/reports/` folder with module/controller/service/dtos
   - Add ReportsModule to `backend/src/app.module.ts`
   - Implement endpoints with proper guards (@UseGuards, @Roles)

2. **Frontend**:
   - Create service file: `src/services/reportsService.js`
   - Implement API calls (GET, POST, PATCH)
   - Create UI component: `src/app/reports/ReportsPage.jsx`
   - Add route: `src/app/routes.jsx`
   - Integrate into relevant page (e.g., profile view with "Report" button)

3. **Testing**:
   - Add backend tests in `backend/test/reports.spec.ts`
   - Add frontend tests (optional, jest + react-testing-library)

4. **Deployment**:
   - Update migration on staging/prod database
   - Rebuild and redeploy backend
   - Rebuild and redeploy frontend

## Important Files for Context

| File | Purpose |
|------|---------|
| `backend/prisma/schema.prisma` | Full data model (enums, tables, relationships) |
| `backend/src/main.ts` | NestJS bootstrap, CORS, validation pipe setup |
| `backend/src/auth/` | JWT strategy, roles guards, login/signup logic |
| `backend/src/profile/profile.controller.ts` | Profile endpoints (GET, PATCH step1–step5) |
| `src/context/AuthContext.jsx` | Auth state management, login/logout |
| `src/services/api.js` | Axios instance, token interception, 401 handling |
| `src/app/routes.jsx` | Frontend route definitions, role-based route wrappers |
| `tailwind.config.js` | Tailwind theme customization (colors, borders, sidebar) |
| `infra/docker-compose.yml` | Production deployment: Postgres, NestJS, Nginx |
| `backend/jest.config.js` | Test configuration (ts-jest, test regex) |

---

**Last Updated**: May 2026

