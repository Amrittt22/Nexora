# Nexora — System Architecture

This document describes the implementation in the repository. Planned capabilities are identified as such; the detailed feature roadmap is in [`../NEXORA_PLAN.md`](../NEXORA_PLAN.md).

## 1. High-level architecture

Nexora consists of a React and TypeScript frontend, an Express REST API, a Socket.IO real-time server, and PostgreSQL persistence accessed through Prisma 7. Supabase Auth provides user authentication. Supabase hosts the PostgreSQL database used by the configured deployment.

```mermaid
flowchart LR
    USER[User] --> FE[React + TypeScript frontend]
    FE --> AUTH[Supabase Auth]
    FE -->|Bearer token, REST requests| API[Express REST API]
    FE <-->|Authenticated task and comment events| SOCKET[Socket.IO]
    API --> MW[Auth, validation, error middleware]
    MW --> ROUTES[Feature routes and services]
    ROUTES --> PRISMA[Prisma 7 + PostgreSQL adapter]
    PRISMA <--> DB[(PostgreSQL)]
    SOCKET -->|Verify Supabase access token| AUTH
    SOCKET -->|Check workspace membership| DB
    ROUTES -->|Emit task/comment changes| SOCKET
    API -->|JSON response| FE
```

Frontend dependencies are declared in `frontend/package.json`; backend dependencies are in `backend/package.json`. The application uses React 18, TypeScript, Vite 6, Tailwind CSS 3, Express 4, Socket.IO 4, Zod, Prisma 7 and `@prisma/adapter-pg`. Redis is not integrated.

## 2. Frontend architecture

The source root is `frontend/src/`.

```text
app/                    Application composition and shared app types
components/             Shared layout, dialogs, task, notification and workspace UI
  layout/               Sidebar and AppHeader
  modals/               Task modal composition
  notifications/        Notification dropdown
  tasks/                Task views, form pickers, pagination, comments and activity
  ui/                   Shared modal primitive
  workspaces/           Workspace and invitation dialogs, member panel
features/               Feature pages and feature-specific components
  auth/                 Auth context, sign-in/up and password reset pages
  dashboard/            Overview page
  invites/              Invitation acceptance page
  landing/               Landing page
  settings/              Settings page
  sprints/               Sprint page, form/detail components and utilities
  timeline/              Project timeline, primitives and date/grouping utilities
hooks/                  Data, editor-state, theme and real-time hooks
lib/                    API and Supabase clients
services/               REST and Socket.IO communication
types/                   Shared type directory
utils/                   Shared utility directory
```

`App.tsx` composes the authenticated application and feature flows. Pages and shared components render UI and invoke hooks. Hooks own reusable data fetching, local state and event subscriptions; services encapsulate HTTP or socket communication. `lib/api.ts` obtains the current Supabase access token and adds a Bearer header to API requests. `lib/supabase.ts` configures the frontend Supabase client.

Notable extracted components and utilities currently present include:

- `components/layout/Sidebar.tsx` and `AppHeader.tsx` for the main application shell.
- `components/workspaces/WorkspaceModals.tsx` and `InviteModals.tsx` for workspace and invitation dialogs.
- `components/tasks/TaskFormPickers.tsx` and `TaskPaginationBar.tsx` for task form selection and paginated-list controls.
- `features/sprints/SprintFormModal.tsx`, `SprintDetailPanel.tsx`, and `sprintUtils.ts` for sprint editing, details and helpers.
- `features/timeline/TimelinePrimitives.tsx` and `timelineUtils.ts` for timeline UI elements and date/layout helpers.
- `features/dashboard/OverviewPage.tsx` and `features/settings/SettingsPage.tsx` for overview and settings pages.
- `hooks/useTaskEditorState.ts` for task editor state.

The `features/projects/`, `features/tasks/`, and `features/issues/` directories exist, but currently contain placeholders rather than standalone feature implementations. The issue feature is planned.

## 3. Backend architecture

The backend is under `backend/`.

```text
src/
  app.ts                  Express app and route mounting
  server.ts               HTTP server and Socket.IO startup
  dev-server.ts           Development environment bootstrap
  config/                 Prisma, Supabase, realtime and test DB configuration
  middleware/             Authentication, validation and error handling
  modules/                Feature schemas, services and task realtime helpers
  routes/                 REST route handlers, including workspace invitations
  utils/                  Shared API response helpers
  test/                   Integration setup and API integration tests
  generated/prisma/       Generated Prisma client
prisma/
  schema.prisma           Prisma data model
  migrations/             Database migration history
```

Feature modules include labels, notifications, projects, sprints, tasks and workspaces; auth and issues module directories currently hold placeholders. Task implementation includes shared helpers, a task relation service, task activity, comment and realtime modules. Invitation business logic and authorization live in `modules/workspaces/`; invitation endpoints are separated in `routes/workspace-invite.routes.ts`. `config/` contains the Prisma client, Supabase clients and Socket.IO initialization.

### REST request flow

```text
Client → Route → Middleware / validation → Feature service → Prisma → PostgreSQL
       ← Standard JSON response ← Route / error middleware ← Service result
```

`app.ts` mounts feature routers under `/api/v1`. Routes apply `requireAuth` to protected operations and use Zod validation middleware where a request body has a schema. Services enforce domain and workspace access rules, perform database reads/writes through Prisma, and return results to route handlers. Shared response helpers standardize success and error payloads; centralized not-found and error handlers are registered last.

## 4. Real-time architecture

### Server and authentication

`server.ts` creates one Node HTTP server from the Express application and attaches Socket.IO to that server. Socket.IO allows WebSocket and polling transports and uses `FRONTEND_URL` for CORS. `config/realtime.ts` initializes a Supabase client using `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`.

Every socket handshake must provide an access token in `handshake.auth.token`. The server verifies it using Supabase `auth.getUser(token)` and stores the authenticated user ID in `socket.data.userId`. Invalid, expired or absent tokens fail the connection.

### Workspace rooms and event delivery

The client requests `workspace:join` with a workspace ID. The server does not trust the supplied ID: it queries `WorkspaceMember` for a row matching both that workspace and the authenticated socket user. Only a confirmed member joins `workspace:<workspaceId>`. `workspace:leave` removes the socket from that room. Task and comment events are broadcast to the workspace room, so connected room members receive them.

```mermaid
sequenceDiagram
    participant UI as Frontend hooks
    participant SVC as realtime.service.ts
    participant IO as Socket.IO server
    participant SB as Supabase Auth
    participant DB as PostgreSQL via Prisma
    participant REST as Express REST API

    UI->>SVC: Connect using current session
    SVC->>IO: Socket handshake with access token
    IO->>SB: auth.getUser(token)
    SB-->>IO: Verified user identity
    IO-->>SVC: Authenticated connection
    SVC->>IO: workspace:join(workspaceId)
    IO->>DB: Find membership for user and workspace
    DB-->>IO: Membership result
    IO-->>SVC: Join acknowledged or rejected
    REST->>DB: Persist task or comment change
    REST->>IO: Emit task:changed or comment:changed
    IO-->>UI: Broadcast within workspace room
    UI->>REST: Refetch relevant task/comment data
    REST->>DB: Read current persisted state
    DB-->>REST: Current data
    REST-->>UI: JSON response
```

Task service change handlers emit `task:changed` with project ID, task ID, action and timestamp. Comment service handlers emit `comment:changed` with project ID, task ID, comment ID, action and timestamp. Realtime helper modules look up the project's workspace before broadcasting. The frontend `services/realtime.service.ts` maintains a socket, fetches a fresh Supabase session token on connect/reconnect, remembers joined workspace IDs and rejoins after reconnection. `hooks/useRealtime.ts` connects and joins/leaves the active workspace. `useTaskRealtime.ts` filters task events by project and asks task data to refresh; `useCommentRealtime.ts` filters by project/task and invokes the comments reload callback.

Socket messages carry change notices, not authoritative record data. Task and comment persistence happens through REST routes and Prisma first. After an event, the frontend reloads the relevant data over REST, so PostgreSQL remains the source of truth. Reconnection retries and rejoins rooms, but there is no history cursor or missed-event replay/snapshot protocol; a disconnect can leave stale view data until another refresh. Comment realtime hook is present for the task-comment view.

**Implemented:** live task and comment change events.

**Pending:** live notification and unread-count synchronization, online presence, live project and sprint changes, robust reconnection/resynchronization, and simultaneous-edit conflict handling. Notifications currently persist in PostgreSQL and are fetched through REST.

## 5. Database architecture

`backend/prisma/schema.prisma` is the source for the Prisma data model. PostgreSQL is accessed through Prisma 7 and the PostgreSQL adapter. Supabase Auth owns authentication identities; the application `User` model stores the Nexora user record linked by user ID in application logic.

The principal models and relations are:

```mermaid
erDiagram
    USER ||--o{ WORKSPACE_MEMBER : membership
    WORKSPACE ||--o{ WORKSPACE_MEMBER : members
    WORKSPACE ||--o{ WORKSPACE_INVITE : invitations
    USER ||--o{ WORKSPACE_INVITE : sends
    WORKSPACE ||--o{ PROJECT : contains
    PROJECT ||--o{ TASK : contains
    PROJECT ||--o{ SPRINT : plans
    SPRINT o|--o{ TASK : groups
    WORKSPACE ||--o{ LABEL : defines
    TASK ||--o{ TASK_LABEL : tagged
    LABEL ||--o{ TASK_LABEL : applied
    TASK ||--o{ TASK_ASSIGNEE : assigned
    USER ||--o{ TASK_ASSIGNEE : receives
    PROJECT ||--o{ TASK_ACTIVITY : records
    TASK o|--o{ TASK_ACTIVITY : relates
    USER o|--o{ TASK_ACTIVITY : acts
    TASK ||--o{ COMMENT : has
    USER ||--o{ COMMENT : authors
    USER ||--o{ NOTIFICATION : receives
    USER o|--o{ NOTIFICATION : triggers
    TASK o|--o{ NOTIFICATION : concerns
```

Optional relations use `o|` at the optional end (for example, a task may have no sprint or creator). `TaskLabel` and `TaskAssignee` are explicit join models. The diagram follows the current schema and omits scalar columns and indexes for readability. Issues are not yet modeled. Schema evolution uses `backend/prisma/migrations/`; no schema changes are part of this documentation update.

## 6. Authentication and authorization

- The frontend Supabase client manages sign-up, sign-in, sessions, sign-out and password recovery. Requests obtain the current access token and send it as `Authorization: Bearer ...`.
- Express `requireAuth` parses the Bearer token and verifies it through Supabase `auth.getUser()`. The verified user is attached to the request context.
- Workspace-scoped services and route authorization check membership and role on the backend. Workspace roles are OWNER, ADMIN and MEMBER; permissions depend on the operation.
- Socket.IO uses the same Supabase token verification model. Workspace room joining independently verifies a matching workspace membership before admitting the socket.
- Room event delivery is scoped by workspace. Project/task IDs in a client subscription do not grant access by themselves.

No secret values belong in documentation. Local variable names and setup guidance are in the README and `.env.example`.

## 7. Testing architecture

The backend uses Vitest. `backend/vitest.config.ts` includes `src/**/*.test.ts` and runs the shared test setup. Unit tests currently cover authentication token parsing, task and sprint schemas, task sorting, and workspace invitation authorization. Supertest integration tests under `backend/src/test/integration/` cover comments, notifications and role-based access. Backend commands are:

```bash
cd backend
npm test
npm run test:unit
npm run test:integration
npm run build
```

Integration setup requires `backend/.env.test` with `TEST_DATABASE_URL`. The guard in `config/test-database.ts` only accepts PostgreSQL on `localhost` or `127.0.0.1` with database name `devflow_test`. The integration environment has known configuration and migration/schema alignment issues, so full integration success is not established. Do not point tests or migration commands at production.

The frontend has `frontend/vitest.config.ts` and `features/timeline/taskGrouping.test.ts`, but its package manifest declares neither a test script nor Vitest dependency. `npm run build` is the available frontend build command. No automated browser end-to-end suite is configured. Manual responsive, theme, accessibility and regression checks are listed in [`phase-3-manual-regression.md`](phase-3-manual-regression.md).

## 8. Environment and startup

The backend reads `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `FRONTEND_URL` and optionally `PORT`. The frontend reads `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` and `VITE_API_URL`. Test setup additionally reads `TEST_DATABASE_URL` from the backend test environment file. Refer to the README for local setup. Never place server-only credentials in frontend variables or commit populated environment files.
