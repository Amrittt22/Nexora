# Nexora

**A Full-Stack Project Management and Team Collaboration Platform**

Nexora is a full-stack project management and team collaboration platform for software teams. Teams can manage workspaces, projects, tasks, and sprints, collaborate through comments and notifications, and follow development progress through shared timelines and realtime updates.

It provides workspace-based collaboration with role-based access control, task management, comments, activity history, database-backed notifications, sprint planning, and a project timeline.

## Features

### Authentication and Workspaces

- Supabase authentication with email sign-up and sign-in.
- Secure session management and password recovery.
- Workspace creation and membership.
- Role-based access control with OWNER, ADMIN, and MEMBER roles.
- Workspace invitations with email delivery and acceptance.
- Invitation listing, resend, and revocation.

### Project and Task Management

- Create, list, select, and permanently delete projects inside workspaces.
- Project deletion is restricted to workspace OWNER and ADMIN roles and requires confirmation. Related project-owned data is removed safely; workspace labels, memberships, and other projects are preserved.
- Create, edit, and delete tasks.
- Task statuses: TODO, IN_PROGRESS, and DONE.
- Task priorities: LOW, MEDIUM, and HIGH.
- Optional task due dates.
- Drag-and-drop task status updates.
- Assign tasks to workspace members.
- Reusable workspace labels with custom colors.
- Server-side task search, filtering, sorting, and pagination.

### Multiple Project Views

- **Overview View:** Project overview and progress information.
- **Board View:** Organize tasks by status.
- **List View:** View and manage tasks in a structured list.
- **Calendar View:** Visualize tasks by due date.
- **Sprints View:** Create and manage project sprints, assign tasks, synchronize task visibility, and track sprint progress.
- **Timeline View:** Gantt-style project timeline showing sprint date ranges and task deadlines, with week/month navigation and filters.

### Sprint Planning

- Project-scoped sprints with unique names per project.
- Sprint goals, start dates, and end dates.
- Sprint lifecycle: PLANNED, ACTIVE, and COMPLETED.
- Assign existing project tasks to a sprint.
- A task can belong to at most one sprint.
- Remove tasks from sprints without deleting the tasks.
- Sprint progress calculated from the completion status of its assigned tasks.
- Completing a sprint does not automatically mark unfinished tasks as DONE.

### Collaboration

- Task comment creation with author-based editing and deletion permissions (comment CRUD).
- Task activity history.
- In-app notifications for:
  - New task assignments.
  - New comments.
  - Task updates.
- Notification unread count.
- Individual and bulk notification read management.
- Task navigation from notification items when the task is available in the selected project.
- Realtime task, comment, notification, project, and sprint updates for authorized workspace members.
- Online workspace member presence and presence synchronization.
- Reconnection handling that rejoins authorized workspace rooms and refreshes relevant data. REST APIs remain authoritative.

### Frontend and UI

- Consistent Nexora geometric brand mark across the application shell, landing page, and authentication screens.
- Unified workspace switcher button with keyboard navigation, visible keyboard focus, and outside-click/Escape dismissal.
- Sidebar account and header profile dropdowns with outside-click and Escape dismissal.
- Shared workspace and project icons plus a reusable user avatar component. Workspace/member avatars remain associated with their respective users; they are separate from the signed-in user's profile picture.
- Responsive landing page in Nexora's deep navy and lime-green design direction.

### Profile and Account Management

- Upload, replace, and remove the signed-in user's profile picture from Settings → Account.
- JPG, PNG, and WebP files are supported, up to 2 MB. Browser validation checks declared MIME type and file size; it does not inspect image contents.
- Supabase Storage keeps avatar objects in the public `avatars` bucket. Authenticated Storage operations are restricted by RLS to the user's own folder; public URLs are readable by anyone who has the URL.
- PostgreSQL stores the avatar object path, not an arbitrary image URL.
- Shared profile state keeps the Sidebar, Header, and Settings view in sync after profile changes.
- Initials appear when no profile picture exists or an image fails to load. Loading, validation, upload, save, removal, and error states are handled in the account UI.

### Engineering

- Feature-oriented backend architecture.
- Protected REST API endpoints.
- Workspace-scoped authorization.
- Prisma database migrations.
- Reusable Zod request-body validation middleware across applicable API routes.
- Consistent API success and error response formats.
- Frontend API clients that read standardized error messages with backward-compatible fallbacks.
- Keyboard-operable modal dialogs with focus trapping, Escape-to-close, and focus restoration.
- Retryable load errors and accessible loading announcements across key application sections.
- Automated backend tests using Vitest and Supertest.
- Frontend production build runs TypeScript project checks followed by Vite.
- Frontend `npm test` runs Node.js tests for notification behavior and profile-picture file validation.
- Production landing renders were inspected at desktop and narrow mobile widths. Authenticated dropdown interactions have not been verified in a live signed-in browser session.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React 18, TypeScript, Vite 6, Tailwind CSS |
| Authentication | Supabase Auth |
| Object storage | Supabase Storage (`avatars` public bucket) |
| Backend | Node.js, Express.js 4, TypeScript, REST APIs, Socket.IO |
| Validation | Zod |
| Database | PostgreSQL through Supabase |
| ORM and adapter | Prisma 7, PostgreSQL driver adapter (`@prisma/adapter-pg`) |
| Backend testing | Vitest, Supertest |
| Version control | Git, GitHub |

Redis is a planned infrastructure addition and is not currently integrated.

## Architecture

The React frontend uses Supabase Auth for sessions, calls the Express REST API, and connects to the Socket.IO server for collaboration events. The backend verifies identity and workspace authorization before protected operations. Prisma persists application data in PostgreSQL. Supabase Storage serves profile pictures from the public `avatars` bucket; authenticated writes are restricted to each user's folder by Storage RLS. Notifications are database-backed; Socket.IO events notify user or workspace rooms and prompt clients to refresh authoritative REST data.

Project deletion uses `DELETE /api/v1/projects/:projectId`. The backend checks the authenticated user's workspace membership and OWNER/ADMIN role, deletes the project in a Prisma transaction, and relies on the existing database relations to remove dependent project data. It emits `project:changed` with action `deleted` only after deletion succeeds. Workspace-owned labels and memberships are retained.

```mermaid
flowchart TD
    U[User] --> FE[React Frontend]
    FE --> AUTH[Supabase Auth]
    FE --> API[Express REST API]
    FE <-->|Collaboration events| RT[Socket.IO]
    RT --> DB[(PostgreSQL membership check)]
    API --> MW[Authentication Middleware]
    MW --> MOD[Feature Modules]
    MOD --> RT
    MOD --> PRISMA[Prisma 7]
    PRISMA --> DB[(PostgreSQL)]
    DB --> PRISMA
    PRISMA --> MOD
    MOD --> API
    API --> FE
```

### Request Flow

```text
User Interaction
      ↓
React Component
      ↓
Custom Hook
      ↓
Frontend Service
      ↓
Express REST API
      ↓
Authentication Middleware
      ↓
Feature Service
      ↓
Prisma ORM
      ↓
PostgreSQL
```

For more details, see [`docs/architecture.md`](docs/architecture.md).

### Current User Flow

1. Sign in with Supabase email authentication or recover an account.
2. Create or select a workspace, then invite teammates and manage membership.
3. Create or select a project. Workspace owners and administrators can permanently delete a project after reviewing its confirmation dialog.
4. Create, assign, label, search, filter, sort, and manage tasks in Overview, Board, List, and Calendar views.
5. Plan work in sprints, assign tasks, track progress, and use the project timeline.
6. Discuss work through task comments and activity history, and follow database-backed notifications.
7. Collaborate through realtime task, comment, notification, project, sprint, and presence updates.

## Key Engineering Decisions

### PostgreSQL and Prisma as the persistence layer

PostgreSQL stores Nexora's workspaces, memberships, projects, tasks, sprints, comments, activity, labels, and notifications. Backend services access it through Prisma 7 and the PostgreSQL driver adapter. The database relations also enforce ownership and dependent-record behavior, including project deletion cascades.

### REST APIs as the authoritative data layer

The frontend sends application reads and mutations to the Express API with its Supabase access token. Backend routes authenticate and authorize requests, validate applicable inputs, and call feature services that use Prisma. After realtime notices, clients reload current records through REST instead of treating event payloads as complete or authoritative state.

### Socket.IO for collaboration notices

Socket.IO complements REST by delivering change events to connected, authorized users. Events identify the affected task, comment, project, sprint, or notification and describe the action. Frontend hooks use those notices to refresh or reconcile the relevant view; persistence and mutation results remain in PostgreSQL and the REST API.

### Optimistic concurrency for task edits

Tasks carry a version number. Task mutations use atomic version checks so an edit based on a stale version returns HTTP `409 Conflict` with code `TASK_VERSION_CONFLICT`. This protects task edits, labels, assignees, sprint assignment and removal, and deletion. Changes to tasks caused by sprint deletion or workspace member removal also account for task versions where applicable. When an edit conflicts, the frontend keeps the unsaved draft and lets the user copy it or explicitly load the latest server version. A successful save continues through the existing realtime event flow: OCC prevents stale writes, while Socket.IO distributes change notifications to connected clients.

### Workspace-scoped authorization

Protected API requests use the verified Supabase user ID. Services check that user’s membership in the workspace owning the requested project or resource, then apply operation-specific role rules. Socket connections join a workspace room only after the backend confirms a matching workspace membership; a client-supplied workspace ID alone grants no access.

### Database-backed notifications

Notification records and read state are stored in PostgreSQL. Task assignments, task updates, and comments create notifications for relevant users as part of the corresponding database work. The backend then emits `notification:changed` to each recipient’s private room; clients reload notification data and the unread count through REST.

### Transactions for related writes

Prisma transactions keep related Nexora changes consistent. For example, task creation can persist the task, activity entry, assignments, and assignment notifications together; task updates group the task change, activity, and notifications; workspace creation groups the user upsert with workspace and owner membership creation. Project deletion checks membership and removes the project within a transaction, then emits its change event after the transaction succeeds.

### Supabase Auth for identity

Supabase Auth manages email authentication and frontend sessions. The frontend sends the session access token as a Bearer token. Express `requireAuth` verifies it with Supabase `auth.getUser()` before setting the authenticated user context. Socket.IO handshakes independently verify the current access token before accepting a connection.

## Realtime Architecture

Realtime updates follow a mutation-first flow:

1. A user performs an action in Nexora.
2. The frontend sends the mutation through the REST API.
3. The backend authenticates the request and checks resource and workspace permissions.
4. A feature service persists the change in PostgreSQL through Prisma.
5. After successful persistence, the backend emits the corresponding Socket.IO event.
6. Authorized connected clients receive the event in a private user room or verified workspace room.
7. Clients refresh authoritative records through the REST API, or reconcile local project-list state for a project deletion.

| Event | Delivery | Client response |
|---|---|---|
| `task:changed` | Workspace room | Refresh affected project task data |
| `comment:changed` | Workspace room | Refresh comments for the affected task |
| `notification:changed` | Recipient's private user room | Refresh notifications and unread count |
| `project:changed` | Workspace room | Refresh project data or remove a deleted project |
| `sprint:changed` | Workspace room | Refresh sprint and task visibility data |
| `workspace:presence:changed` | Workspace room | Update online member state |
| `workspace:presence:snapshot` | Requesting socket after an authorized sync | Replace local online member state |

Each socket is authenticated before connection and automatically joins `user:<userId>` for private notification delivery. A client requests `workspace:join`; the server checks `WorkspaceMember` for that authenticated user and workspace before joining `workspace:<workspaceId>`. Presence tracks socket IDs per user and workspace, so a user remains online while any of their connections (including another tab) is active. The server sends current presence through a snapshot and broadcasts changes as connections join or leave.

The shared frontend Socket.IO service enables reconnection, obtains the current Supabase session token for connection authentication, remembers joined workspace IDs, and requests those joins again after reconnecting. Realtime hooks refresh relevant data or request a new presence snapshot. Socket payloads are change notices; they do not replace REST reads or PostgreSQL as the source of truth. Task OCC rejects stale writes with `409 Conflict` and `TASK_VERSION_CONFLICT`; Socket.IO distributes successful change notifications but does not resolve concurrent edits.

### Task update event sequence

```mermaid
sequenceDiagram
    actor A as User A
    participant UIA as Nexora frontend A
    participant API as Express REST API
    participant Auth as Supabase Auth
    participant DB as PostgreSQL via Prisma
    participant IO as Socket.IO server
    participant Room as Authorized workspace room
    participant Hook as Frontend B realtime hook
    participant UIB as Nexora frontend B

    A->>UIA: Update a task
    UIA->>API: PATCH /api/v1/tasks/:taskId with Bearer token
    API->>Auth: Verify Supabase access token
    Auth-->>API: Verified user identity
    API->>DB: Check workspace membership and persist task/activity/notifications
    DB-->>API: Transaction committed
    API->>IO: Emit task:changed(projectId, taskId, updated)
    IO->>Room: Broadcast to authorized workspace members
    Room-->>Hook: task:changed notice
    Hook->>UIB: Request refresh for affected project
    UIB->>API: GET /api/v1/projects/:projectId/tasks
    API->>DB: Read current task state
    DB-->>API: Persisted task data
    API-->>UIB: Authoritative REST response
```

## Project Structure

```text
Nexora/
│
├── frontend/
│   └── src/
│       ├── app/
│       ├── components/
│       │   ├── layout/
│       │   ├── modals/
│       │   ├── tasks/
│       │   ├── notifications/
│       │   ├── ui/
│       │   └── workspaces/
│       ├── features/
│       │   ├── auth/
│       │   ├── dashboard/
│       │   ├── invites/
│       │   ├── issues/          # placeholder
│       │   ├── landing/
│       │   ├── projects/        # placeholder
│       │   ├── profile/
│       │   │   ├── avatar.service.ts
│       │   │   ├── avatar.validation.ts
│       │   │   └── avatar.validation.test.mjs
│       │   ├── settings/
│       │   │   └── SettingsPage.tsx
│       │   ├── sprints/
│       │   ├── tasks/           # placeholder
│       │   └── timeline/
│       ├── hooks/
│       ├── lib/
│       ├── services/
│       ├── types/
│       └── utils/
│
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── migrations/
│   └── src/
│       ├── config/
│       ├── middleware/
│       ├── modules/
│       │   ├── auth/            # placeholder
│       │   ├── issues/          # placeholder
│       │   ├── labels/
│       │   ├── projects/
│       │   ├── sprints/
│       │   ├── tasks/
│       │   ├── workspaces/
│       │   └── notifications/
│       ├── routes/
│       ├── utils/
│       ├── test/
│       └── generated/
│
├── docs/
│   ├── architecture.md
│   ├── phase-3-manual-regression.md
│   └── product-plan.md
│
├── NEXORA_PLAN.md
└── README.md
```

## Getting Started

### Prerequisites

Install the following:

- Node.js
- npm
- Git
- A Supabase project with Email authentication enabled
- PostgreSQL access through your Supabase project

### 1. Clone the repository

```bash
git clone https://github.com/Amrittt22/Nexora.git
cd Nexora
```

### 2. Configure Supabase

1. Create a Supabase project.
2. Enable Email authentication.
3. Configure the frontend redirect URLs.
4. Add `http://localhost:5173/**` to the allowed redirect URLs.
5. Obtain the project URL and publishable key.
6. Obtain the PostgreSQL Session Pooler connection string.

Password recovery uses:

```text
http://localhost:5173/reset-password
```

Invitation acceptance uses:

```text
http://localhost:5173/invite
```

Both routes must be permitted in Supabase Redirect URLs.

### 3. Configure backend environment variables

Create `backend/.env`:

```env
DATABASE_URL="your-supabase-postgresql-connection-string"

SUPABASE_URL="https://your-project-ref.supabase.co"
SUPABASE_PUBLISHABLE_KEY="your-publishable-key"
SUPABASE_SECRET_KEY="your-server-only-secret-key"

FRONTEND_URL="http://localhost:5173"
PORT=4000
```

### 4. Configure frontend environment variables

Create `frontend/.env`:

```env
VITE_SUPABASE_URL="https://your-project-ref.supabase.co"
VITE_SUPABASE_PUBLISHABLE_KEY="your-publishable-key"
VITE_API_URL="http://localhost:4000"
```

**Security:** Never commit `.env` files, database URLs, or server-side Supabase secrets to GitHub.

### 5. Install backend dependencies

```bash
cd backend
npm install
```

Generate the Prisma client:

```bash
npm run prisma7:generate
```

Apply database migrations using the project's Prisma 7 executable and configuration:

```bash
.\node_modules\.bin\prisma7.cmd migrate deploy --config prisma7.config.ts
```

Start the backend:

```bash
npm run dev
```

The backend runs at:

```text
http://localhost:4000
```

### 6. Install frontend dependencies

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

The frontend normally runs at:

```text
http://localhost:5173
```

The environment variable names shown above are read by the application and its
configuration. Use local values for your own Supabase project; do not commit
environment files.

## API Response Format

Successful API responses include `success: true` and keep their resource fields at the top level.

Example:

```json
{
  "success": true,
  "task": {
    "id": "task-id"
  }
}
```

Error responses use a consistent `success: false` and `message` shape:

```json
{
  "success": false,
  "message": "You cannot access this task"
}
```

Request bodies are validated on the backend with reusable Zod validation middleware. The frontend API clients read the standardized `message` field and retain a fallback for legacy `error` responses during migration.

## API Endpoints

All protected endpoints require a valid Supabase Bearer access token.

The paginated task endpoint accepts `page`, `limit` (1–100), `sortBy` (`createdAt`, `updatedAt`, `dueDate`, `title`, or `priority`), `order` (`asc` or `desc`), `search`, `status`, `priority`, and `dueDate` (`WITH_DUE_DATE` or `WITHOUT_DUE_DATE`). Filters apply before pagination and the response includes matching-result pagination metadata. The unpaginated tasks endpoint remains available for Board, Calendar, Overview, Sprints, and Timeline views.

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/v1/auth/me` | Get authenticated user |
| PATCH | `/api/v1/auth/avatar` | Save the authenticated user's avatar object path |
| DELETE | `/api/v1/auth/avatar` | Clear the authenticated user's avatar object path |

### Workspaces and Projects

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/v1/workspaces` | List user's workspaces |
| POST | `/api/v1/workspaces` | Create workspace |
| GET | `/api/v1/workspaces/:workspaceId/projects` | List workspace projects |
| POST | `/api/v1/workspaces/:workspaceId/projects` | Create project |
| DELETE | `/api/v1/projects/:projectId` | Permanently delete a project (OWNER/ADMIN only) |
| GET | `/api/v1/workspaces/:workspaceId/members` | List workspace members |

### Invitations

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/v1/workspaces/:workspaceId/invites` | Create invitation |
| GET | `/api/v1/workspaces/:workspaceId/invites` | List invitations |
| POST | `/api/v1/workspaces/invites/:inviteId/accept` | Accept invitation |
| DELETE | `/api/v1/workspaces/:workspaceId/invites/:inviteId` | Revoke invitation |

### Tasks and Labels

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/v1/projects/:projectId/tasks` | List project tasks, including sprint assignment |
| GET | `/api/v1/projects/:projectId/tasks/paginated` | Filter, sort, and paginate project tasks for List view |
| POST | `/api/v1/projects/:projectId/tasks` | Create task |
| PATCH | `/api/v1/tasks/:taskId` | Update task |
| DELETE | `/api/v1/tasks/:taskId` | Delete task |
| PUT | `/api/v1/tasks/:taskId/labels` | Replace task labels |
| PUT | `/api/v1/tasks/:taskId/assignees` | Replace task assignees |
| GET | `/api/v1/workspaces/:workspaceId/labels` | List workspace labels |
| POST | `/api/v1/workspaces/:workspaceId/labels` | Create label |

### Sprints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/v1/projects/:projectId/sprints` | List project sprints |
| POST | `/api/v1/projects/:projectId/sprints` | Create sprint |
| GET | `/api/v1/projects/:projectId/sprints/:sprintId` | Get sprint details |
| PATCH | `/api/v1/projects/:projectId/sprints/:sprintId` | Update sprint |
| DELETE | `/api/v1/projects/:projectId/sprints/:sprintId` | Delete sprint |
| PATCH | `/api/v1/projects/:projectId/sprints/:sprintId/start` | Start sprint |
| PATCH | `/api/v1/projects/:projectId/sprints/:sprintId/complete` | Complete sprint |
| PUT | `/api/v1/projects/:projectId/sprints/:sprintId/tasks` | Assign tasks to sprint |
| DELETE | `/api/v1/projects/:projectId/sprints/:sprintId/tasks/:taskId` | Remove task from sprint |

### Task Collaboration

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/v1/tasks/:taskId/activity` | Get task activity |
| GET | `/api/v1/tasks/:taskId/comments` | List task comments |
| POST | `/api/v1/tasks/:taskId/comments` | Create comment |
| PATCH | `/api/v1/comments/:commentId` | Update comment |
| DELETE | `/api/v1/comments/:commentId` | Delete comment |

### Notifications

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/v1/notifications` | List notifications |
| GET | `/api/v1/notifications/unread-count` | Get unread count |
| PATCH | `/api/v1/notifications/read-all` | Mark all as read |
| PATCH | `/api/v1/notifications/:id/read` | Mark one as read |

## Testing and verification

The backend uses Vitest and Supertest. Run the available backend tests and builds with:

```bash
cd backend
npm test
npm run test:unit
npm run test:integration
npm run build
```

Build the frontend with:

```bash
cd frontend
npm run build
```

Backend automated coverage includes authentication middleware, task and sprint schemas and sorting, invitation authorization, and integration flows for comments, notifications, RBAC, project deletion, and database integrity. The project deletion integration suite checks dependent-record removal, role authorization, isolation, and preservation of workspace-owned data.

The backend test setup requires `backend/.env.test` to define `TEST_DATABASE_URL` for a local PostgreSQL database named `devflow_test`. Its guard rejects non-local hosts and other database names. Never use the production Supabase database for destructive tests. Do not run destructive reset commands against production.

The frontend `npm test` script uses Node's built-in runner with `--experimental-strip-types`; its latest run passed 23 tests, including profile-picture file validation. The frontend Vitest configuration is separate from this script. These tests are not browser E2E coverage.

**Latest verification (December 12, 2026):** Frontend TypeScript compilation and production build passed; frontend `npm test` passed 23 tests; backend TypeScript build passed; backend tests passed 99 tests across 12 files; and `git diff --check` passed. The Vite/esbuild access-denied issue was caused by workspace filesystem sandbox restrictions during parent-directory traversal, not by the application or Vite configuration. Running the build outside that sandbox succeeded. These results do not establish full product browser E2E coverage.

No Playwright or Cypress browser E2E setup is currently configured, so authenticated multi-user deletion scenarios and live cross-client browser behavior have not been verified automatically.

See [`docs/phase-3-manual-regression.md`](docs/phase-3-manual-regression.md) for responsive, theme, accessibility, collaboration, and failure-state checks.

## Roadmap

**Next feature:** Nexora Chat — Real-time team messaging. It is planned and not yet implemented.

**Implemented:** Authentication, workspaces, projects and permanent project deletion, task management, collaboration, notifications, sprint planning, project timeline, profile picture management, and realtime task/comment/notification/project/sprint/presence synchronization.

**Planned:** Google OAuth, GitHub OAuth, GitHub repository integration, email integration beyond existing workspace invitations, issue tracking, backend infrastructure improvements, testing and reliability work, UI polish, Docker/CI/CD, and deployment. The non-AI scope targets December 31, 2026; AI remains in a separate roadmap.

See [`NEXORA_PLAN.md`](NEXORA_PLAN.md) for the detailed staged roadmap.

## Engineering Principles

- Backend authorization is mandatory for workspace-scoped operations.
- Database changes are managed through Prisma migrations.
- Business logic is organized into feature-based modules.
- Related database operations use transactions where required.
- Environment secrets are never committed.
- Important functionality is covered by automated tests.
