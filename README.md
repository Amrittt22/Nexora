# Nexora

**A Full-Stack Project Management and Team Collaboration Platform**

Nexora is a full-stack project management and team collaboration platform that helps software teams organize projects, coordinate work in shared workspaces, and track delivery progress. It brings tasks, team collaboration, sprint planning, and project timelines together so teams can see ownership and progress in one place.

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

- Create and manage projects inside workspaces.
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
- **Sprints View:** Create and manage project sprints, assign tasks, and track sprint progress.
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

- Task comments with author-based editing and deletion permissions.
- Task activity history.
- In-app notifications for:
  - New task assignments.
  - New comments.
  - Task updates.
- Notification unread count.
- Individual and bulk notification read management.
- Task navigation from notification items when the task is available in the selected project.
- Real-time task and comment change events for workspace members. The client reloads current data through the REST API after receiving an event.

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

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React 18, TypeScript, Vite 6 |
| Styling | Tailwind CSS |
| Real-time | Socket.IO (server and client) |
| Backend | Node.js, Express.js 4, TypeScript |
| Database | PostgreSQL, Supabase |
| Authentication | Supabase Auth |
| ORM | Prisma 7 |
| Database Adapter | Prisma PostgreSQL adapter (`@prisma/adapter-pg`) |
| Validation | Zod |
| Testing | Vitest, Supertest |
| Version Control | Git, GitHub |

Redis is a planned infrastructure addition and is not currently integrated.

## Architecture

The React frontend uses Supabase Auth, calls the Express REST API, and connects to the Socket.IO server for task and comment change notifications. The API persists application data in PostgreSQL through Prisma. Socket events prompt clients to fetch current records from the API; the database and REST API remain authoritative.

```mermaid
flowchart TD
    U[User] --> FE[React Frontend]
    FE --> AUTH[Supabase Auth]
    FE --> API[Express REST API]
    FE <-->|Task and comment change events| RT[Socket.IO]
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
│       │   ├── issues/
│       │   ├── landing/
│       │   ├── projects/
│       │   ├── settings/
│       │   ├── sprints/
│       │   ├── tasks/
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
│       │   ├── auth/
│       │   ├── issues/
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

### Workspaces and Projects

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/v1/workspaces` | List user's workspaces |
| POST | `/api/v1/workspaces` | Create workspace |
| GET | `/api/v1/workspaces/:workspaceId/projects` | List workspace projects |
| POST | `/api/v1/workspaces/:workspaceId/projects` | Create project |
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

## Testing

The backend uses Vitest and Supertest for automated tests.

Run backend tests:

```bash
cd backend
npm test
```

Run the backend production build:

```bash
npm run build
```

Run the frontend production build:

```bash
cd frontend
npm run build
```

Available commands are `npm test`, `npm run test:unit`, and
`npm run test:integration` in `backend`, plus `npm run build` in both
`backend` and `frontend`. Backend Vitest tests include auth middleware, task
schemas and sorting, sprint schemas, invitation authorization, and Supertest
integration coverage for comments, notifications, and role-based access.

The backend test setup requires `backend/.env.test` to define
`TEST_DATABASE_URL` for a local PostgreSQL database named `devflow_test`; a
guard rejects other hosts or database names. The integration suite also has
known test-environment configuration and schema/migration alignment issues, so
the full suite should not be assumed to pass. The frontend has a Vitest
configuration and a timeline grouping test file, but no frontend test command
or Vitest dependency is declared in `frontend/package.json`. No automated
browser end-to-end suite is configured. These are available commands and
coverage notes, not claims that checks have been run or passed.

See [`docs/phase-3-manual-regression.md`](docs/phase-3-manual-regression.md) for responsive, theme, accessibility, collaboration, and failure-state checks.

### Test Database Safety

Integration tests use a dedicated local PostgreSQL test database configured through the backend test environment.

Never use the production Supabase database for destructive integration test operations. Do not run destructive migration or reset commands against production.

## Roadmap

**Completed:** Core project management, team collaboration, reliability foundations, architecture refactoring, sprint planning, and the project timeline. Task and comment change events are implemented as part of real-time collaboration.

**In progress:** Remaining real-time work includes live notifications and unread counts, online presence, live project and sprint changes, reconnection resynchronization, and simultaneous-edit conflict handling.

**Planned:** GitHub repository integration, email integration, Google and GitHub OAuth, issue tracking, backend infrastructure, testing, UI polish, and deployment. The non-AI scope targets December 31, 2026; AI is outside that scope.

See [`NEXORA_PLAN.md`](NEXORA_PLAN.md) for the detailed development roadmap.

## Engineering Principles

- Backend authorization is mandatory for workspace-scoped operations.
- Database changes are managed through Prisma migrations.
- Business logic is organized into feature-based modules.
- Related database operations use transactions where required.
- Environment secrets are never committed.
- Important functionality is covered by automated tests.
