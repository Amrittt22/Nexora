# Nexora — System Architecture

This document describes the implementation in the repository. Planned capabilities are identified as such; the detailed feature roadmap is in [`../NEXORA_PLAN.md`](../NEXORA_PLAN.md).

## 1. High-level architecture

Nexora consists of a React and TypeScript frontend, an Express REST API, a Socket.IO realtime server, and PostgreSQL persistence accessed through Prisma 7. Supabase Auth provides user authentication. The application is configured to connect to PostgreSQL; this document does not claim a production deployment status.

```mermaid
flowchart LR
    USER[User] --> FE[React + TypeScript frontend]
    FE --> AUTH[Supabase Auth]
    FE -->|Bearer token, REST requests| API[Express REST API]
    FE <-->|Authenticated collaboration events| SOCKET[Socket.IO]
    API --> MW[Auth, validation, error middleware]
    MW --> ROUTES[Feature routes and services]
    ROUTES --> PRISMA[Prisma 7 + PostgreSQL adapter]
    PRISMA <--> DB[(PostgreSQL)]
    SOCKET -->|Verify Supabase access token| AUTH
    SOCKET -->|Check workspace membership| DB
    ROUTES -->|Emit mutation events| SOCKET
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
  ui/                   Shared brand mark, entity icons/avatar, and modal primitive
  workspaces/           Workspace and invitation dialogs, member panel
features/               Feature pages and feature-specific components
  auth/                 Auth context, sign-in/up and password reset pages
  dashboard/            Overview page
  invites/              Invitation acceptance page
  landing/               Landing page
  settings/              Settings page
  sprints/               Sprint page, form/detail components and utilities
  timeline/              Project timeline, primitives and date/grouping utilities
hooks/                  Data, editor-state, and real-time hooks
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
- `components/brand/BrandMark.tsx` for the shared Nexora brand asset and `components/ui/EntityIcons.tsx` for workspace, project, and user avatar marks.
- `components/layout/Sidebar.tsx` implements the unified workspace trigger and workspace menu. The menu supports Arrow Up/Down, Home/End, Escape, outside-click dismissal, and visible keyboard focus. The sidebar account menu and `components/layout/AppHeader.tsx` profile menu use native details/summary controls with Escape and outside-click dismissal.
- Shared identity components are used across the sidebar, landing page, authentication screen, dashboard, task activity/views, and workspace member list. User avatar rendering is used in the sidebar/header, dashboard task activity, task views, and workspace member panel. Avatar URLs supplied by available user metadata are rendered when present; otherwise the avatar uses neutral initials. Profile picture upload and persistence are not implemented. The Prisma `User` model has no avatar URL field; Supabase Storage integration is planned.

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
  routes/                 REST handlers, including project deletion and invitations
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

### Project deletion

```text
React Delete Project Action
          |
          v
Confirmation Modal
          |
          v
DELETE /api/v1/projects/:projectId
          |
          v
Authentication + Workspace Role Check
          |
          v
Project Deletion Service
          |
          v
Prisma Transaction
          |
          v
PostgreSQL Cascade Handling
          |
          v
Commit Successful
          |
          v
Socket.IO project:changed (deleted)
          |
          v
Other Workspace Clients Synchronize
```

The route authenticates with `requireAuth`; the service loads the project and derives its workspace from the database. It checks the authenticated user's membership in that workspace and permits only OWNER or ADMIN. A MEMBER is rejected with 403. A missing project or a user outside its workspace receives 404, preventing cross-workspace project discovery. The client supplies no workspace ID for this operation.

The service deletes inside a Prisma transaction. Existing PostgreSQL foreign-key actions remove the project's tasks, sprints, and task activity; task cascades remove comments, assignee rows, task-label links, and task-linked notifications. Workspace-owned labels and memberships and all unrelated projects/data are preserved. The transaction must complete before the route emits the existing `project:changed` event with the stored project and workspace IDs. Failed and unauthorized deletions emit no event.

The OWNER/ADMIN-only sidebar action opens a confirmation modal showing the project name and associated records. On success, the deleting client removes the project from local state. Clients currently viewing the deleted project also clear its active selection, close task-editor overlays, and navigate to Overview; when another project remains, it becomes the selection fallback. An empty project list leaves the workspace Overview active.

## 4. Real-time architecture

### Server and authentication

`server.ts` creates one Node HTTP server from the Express application and attaches Socket.IO to that server. Socket.IO allows WebSocket and polling transports and uses `FRONTEND_URL` for CORS. `config/realtime.ts` initializes a Supabase client using `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`.

Every socket handshake must provide an access token in `handshake.auth.token`. The server verifies it using Supabase `auth.getUser(token)` and stores the authenticated user ID in `socket.data.userId`. Invalid, expired or absent tokens fail the connection.

### Rooms, events, and synchronization

After authenticating the socket, the server automatically joins the private `user:<userId>` room used for notification updates. The client requests `workspace:join` with a workspace ID. The server does not trust the supplied ID: it queries `WorkspaceMember` for a row matching both that workspace and the authenticated socket user. Only a confirmed member joins `workspace:<workspaceId>`. `workspace:leave` removes the socket from that room.

| Event | Delivery scope | Purpose |
|---|---|---|
| `task:changed` | Workspace room | Task created, updated, or deleted |
| `comment:changed` | Workspace room | Comment created, updated, or deleted |
| `project:changed` | Workspace room | Project created, updated where supported, or deleted |
| `sprint:changed` | Workspace room | Sprint lifecycle and task assignment changes |
| `notification:changed` | Private user room | Notification created/read/read-all; refresh notifications and unread count |
| `workspace:presence:snapshot` | Requesting authorized socket | Current online members after synchronization |
| `workspace:presence:changed` | Workspace room | Online member connections changed |

Task and comment service handlers emit workspace events with relevant IDs, action, and timestamp. The notification service emits to the recipient's private room when notifications are created or their read state changes. Project routes emit through `emitProjectChanged`; sprint mutation routes emit through `emitSprintChanged`, which derives the workspace from the project record. Presence tracks active socket connections per user and workspace, so multiple tabs for one user do not incorrectly count as multiple online members. A workspace member may only request a presence snapshot after a fresh membership check.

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
    REST->>DB: Persist a mutation
    REST->>IO: Emit event to authorized user/workspace room
    IO-->>UI: Broadcast change notice
    UI->>REST: Refetch authoritative data when needed
    REST->>DB: Read current persisted state
    DB-->>REST: Current data
    REST-->>UI: JSON response
```

Task and comment payloads contain change notices, not authoritative record data. Notification records persist in PostgreSQL and clients reload them and their unread count over REST. The frontend `services/realtime.service.ts` maintains one Socket.IO client, refreshes its Supabase session token during connection, enables automatic reconnection, remembers joined workspace IDs, and rejoins those rooms after reconnecting. `useRealtime.ts` joins and leaves the selected workspace. Task, comment, notification, and project/sprint hooks attach event handlers and refresh or reconcile relevant local state. Presence clients request a new snapshot after connect or reconnect.

**Source of truth:** REST APIs and PostgreSQL. Realtime events synchronize clients but do not replace persisted API reads.

**Event invariant:** GET requests must not emit lifecycle events. Sprint detail GET is read-only; sprint lifecycle and task-assignment events are emitted only by their corresponding mutation routes. Starting a sprint emits one `started` event from the start mutation.

Reconnect handlers rejoin rooms and refresh relevant task, project, sprint, notification, and presence data. There is no event history cursor or missed-event replay protocol; synchronization uses fresh API reads/snapshots after reconnection. Task edit conflict handling is implemented with optimistic concurrency control (OCC): task mutations perform atomic version checks and stale writes return `409 Conflict` with `TASK_VERSION_CONFLICT`. The frontend preserves the unsaved draft and offers copy-draft or explicit load-latest actions. Broader multi-user browser verification remains pending.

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
- `features/auth/AuthContext.tsx` keeps authentication in a loading state until Supabase emits its initial auth state. Notification loading waits for that state and a user ID; `hooks/notificationDataController.ts` scopes requests to the active user, deduplicates refreshes, and cancels stale requests on logout or account change. `services/notificationSession.ts` retrieves the latest session token and refreshes it when missing or near expiry before notification REST calls. Notification realtime subscriptions start only for an authenticated user.
- Express `requireAuth` parses the Bearer token and verifies it through Supabase `auth.getUser()`. The verified user is attached to the request context.
- Workspace-scoped services and route authorization check membership and role on the backend. Workspace roles are OWNER, ADMIN and MEMBER; permissions depend on the operation.
- Socket.IO uses the same Supabase token verification model. Workspace room joining independently verifies a matching workspace membership before admitting the socket.
- Room event delivery is scoped by workspace. Project/task IDs in a client subscription do not grant access by themselves.

No secret values belong in documentation. Local variable names and setup guidance are in the README and `.env.example`.

## 7. Testing architecture

The backend uses Vitest. `backend/vitest.config.ts` includes `src/**/*.test.ts` and runs the shared test setup. Unit tests cover authentication token parsing, task and sprint schemas, task sorting, task-assignment notifications, and workspace invitation authorization. Supertest integration tests cover comments, notifications, role-based access, and project deletion/database integrity. Project deletion tests verify OWNER/ADMIN access, MEMBER rejection, unauthenticated and cross-workspace denial, cascaded records, preserved workspace data, and event emission only after success. Backend commands are:

```bash
cd backend
npm test
npm run test:unit
npm run test:integration
npm run build
```

Integration setup requires `backend/.env.test` with `TEST_DATABASE_URL`. The guard in `config/test-database.ts` only accepts PostgreSQL on `localhost` or `127.0.0.1` with database name `devflow_test`. Destructive tests and test migrations must use that guarded local database; never use Supabase production.

**Project deletion verification recorded December 8, 2026:** backend full suite, 98 tests across 12 files, passed; focused project deletion and realtime checks, 18 tests, passed; backend and frontend production builds passed; local database integrity checks passed. Manual project deletion was performed successfully. This verification is feature-specific, not a claim that every feature has full end-to-end coverage.

The frontend `npm test` script uses Node's built-in test runner with `--experimental-strip-types` to run three `.mjs` files: `src/hooks/notificationDataController.test.mjs`, `src/services/notificationSession.test.mjs`, and `src/services/notificationHttp.test.mjs`. They cover delayed auth readiness, session restoration, unauthenticated state, logout/account-switch cancellation, request deduplication, token refresh, and retryable network errors. The latest run passed 15 tests. `frontend/vitest.config.ts` and `src/features/timeline/taskGrouping.test.ts` also exist, but Vitest is not a frontend dependency and the configured `npm test` command does not run that TypeScript test.

**Frontend verification recorded December 10, 2026:** `npm run build` passed, including TypeScript compilation; `npm test` passed (15 tests); and `git diff --check` passed. Production landing renders were inspected at desktop and narrow mobile widths. Authenticated dropdown interactions were not verified in a live signed-in browser session. Vite reported a chunk-size warning. There is no configured Playwright/Cypress browser E2E suite, so these checks do not establish full browser or authenticated multi-user coverage. The authenticated app currently forces the Night theme in `frontend/src/main.tsx`; responsive, accessibility and feature checks are listed in [`phase-3-manual-regression.md`](phase-3-manual-regression.md).

## 8. Environment and startup

The backend reads `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `FRONTEND_URL` and optionally `PORT`. The frontend reads `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` and `VITE_API_URL`. Test setup additionally reads `TEST_DATABASE_URL` from the backend test environment file. Refer to the README for local setup. Never place server-only credentials in frontend variables or commit populated environment files.
