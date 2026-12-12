# Nexora — Development Plan and Roadmap

## Product scope

Nexora is a full-stack collaboration and project management platform for software teams. The non-AI product scope has a target deadline of **December 31, 2026**. AI functionality remains deferred to the separate AI learning and project roadmap.

## Implemented product functionality

### Authentication

- Supabase email authentication and session management.
- Protected backend APIs using verified Supabase access tokens.
- Password recovery.

### Profile and account management — complete

- Added nullable `User.avatarPath` to the Prisma model and database through a migration. PostgreSQL stores the Supabase Storage object path.
- Added authenticated `GET /api/v1/auth/me`, `PATCH /api/v1/auth/avatar`, and `DELETE /api/v1/auth/avatar` endpoints. Avatar mutations use the verified Supabase user identity and restrict paths to that user's folder and expected filename format.
- Configured the public Supabase Storage `avatars` bucket with 2 MB size and JPEG, PNG, and WebP MIME restrictions. Authenticated Storage operations are restricted by RLS to the user's own folder; public object URLs remain readable to anyone who has the URL.
- Implemented upload, replacement, and removal. New object paths are persisted before previous objects are cleaned up, and removal clears the database reference before Storage deletion.
- Added shared profile state and refresh behavior, with Sidebar and Header integration and a Settings → Account interface.
- Added browser-side MIME type and file-size validation, loading and error handling, initials fallback, and broken-image fallback. Validation does not inspect image bytes or prove that the declared MIME type matches the content.
- Workspace/member avatars remain tied to their respective users and are distinct from the signed-in user's profile picture.

**Verification recorded December 12, 2026:** Frontend TypeScript compilation and production build passed; frontend tests passed (23); backend TypeScript build passed; backend tests passed (99 tests across 12 files); and `git diff --check` passed. The Vite/esbuild access-denied error was caused by workspace filesystem sandbox restrictions during parent-directory traversal, not by Vite configuration; the production build passed when run outside that sandbox. No full browser E2E suite is configured.

### Workspaces and collaboration

- Workspace creation and management.
- Workspace roles: OWNER, ADMIN, and MEMBER, enforced by backend authorization.
- Workspace invitations, acceptance, listing, resend, and revocation. Workspace invitations are emailed through the existing Supabase integration.

### Projects

- Project creation, listing, selection, and navigation within workspaces.
- Permanent project deletion, available to OWNER and ADMIN only, with a confirmation dialog.
- Project deletion cascades to project-owned tasks, sprints, and activity and removes task-owned comments, assignments, label links, and task notifications through the existing database relations.
- Workspace-owned labels and memberships, other projects, and unrelated workspace data are preserved.
- Project deletion publishes the existing `project:changed` event so workspace clients remove the project and navigate away from it when selected.

### Task management

- Task creation, editing, and deletion.
- Task assignment to workspace members, labels, and assignees.
- Board, List, Calendar, and Overview views.
- Search, filtering, sorting, and server-side pagination.
- Task activity history and task comments CRUD.

### Notifications

- Database-backed notifications for task assignments, comments, and task updates.
- Read/unread management, unread count, and realtime notification events.

### Sprint and planning

- Sprint creation, editing, starting, completion, and deletion.
- Task assignment to and removal from sprints, with sprint progress tracking.
- Project timeline/Gantt view.
- Realtime sprint lifecycle and task-visibility synchronization.
- Sprint detail GET requests do not emit lifecycle events; lifecycle events are emitted by mutation routes.

### Realtime collaboration — complete

- Live task, comment, notification, project, and sprint changes.
- Online workspace member presence and presence snapshots.
- Socket reconnection, workspace rejoining, and relevant data resynchronization.
- Simultaneous task edit conflict handling using optimistic concurrency control (OCC): tasks have versions, mutations check versions atomically, and stale writes return HTTP `409 Conflict` with `TASK_VERSION_CONFLICT`.
- The frontend preserves an unsaved draft after a conflict and lets the user copy it or explicitly load the latest server version.
- REST APIs and PostgreSQL remain the source of truth; realtime events prompt clients to refresh or reconcile local state.
- OCC prevents stale writes; Socket.IO distributes change notifications.

### Frontend UI polish — completed

- Updated Nexora geometric brand mark used across the sidebar, landing page, and authentication screens.
- Replaced the native workspace selector with one clickable switcher button and an accessible menu supporting Arrow Up/Down, Home/End, Escape, outside-click dismissal, and visible keyboard focus.
- Added consistent outside-click and Escape dismissal to the sidebar account and header profile dropdowns.
- Added shared workspace, project, and user avatar components. Avatar images render from available URLs; neutral initials are used when no image URL exists.
- Integrated shared identity components across the sidebar, landing page, authentication screen, dashboard, task activity, and workspace member list.

**Verification recorded December 10, 2026:** `npm run build` in `frontend` passed, including TypeScript compilation; `npm test` passed (15 tests); and `git diff --check` passed. Production landing renders were inspected at desktop and narrow mobile widths. Authenticated dropdown interactions were not verified in a live signed-in browser session. Vite reported a chunk-size warning. These checks do not represent full browser testing. Updated profile-picture verification is recorded above.

### Reliability and architecture

- Centralized error handling, standardized API responses, and reusable Zod validation.
- Server-side task filtering, sorting, and pagination.
- Accessibility improvements, including keyboard-operable dialogs and focus management.
- Frontend/backend architecture refactoring into feature modules, hooks, services, and reusable UI components.
- Backend Vitest unit and Supertest integration-test infrastructure.

## Project deletion verification status

These checks refer to the project deletion implementation and its current verification state. They do not imply that every product feature has full end-to-end coverage.

- **Automated backend:** full suite passed with 99 tests across 12 files; focused deletion and realtime checks passed with 18 tests.
- **Builds:** backend and frontend production builds passed.
- **Database integrity:** local test-database checks passed for project-owned task, sprint, comment, assignment, label-link, activity, and notification cleanup, while preserving workspace-owned and unrelated data.
- **Manual:** project deletion was manually exercised successfully.
- **Multi-user browser E2E:** not run. No Playwright or Cypress setup was available in the repository; cross-client browser scenarios remain unverified.

Destructive integration tests must use the guarded local PostgreSQL database `devflow_test` only. The test configuration rejects non-local hosts and other database names. Never use Supabase production for destructive tests.

## Project completion tracker and remaining roadmap

### Completed milestone

- [x] **Profile Picture Management** — database avatar path, authenticated profile API, Supabase Storage upload/replacement/removal, shared profile state, Sidebar/Header and Settings integration, validation and fallbacks. Verification is recorded in Implemented product functionality above.

### Stage 1 — Product features

1. [ ] **Nexora Chat — Real-time Team Messaging (active next milestone; planned, not implemented)**
   - Define chat architecture and data model.
   - Add conversation creation and membership management.
   - Implement direct messages and group conversations.
   - Persist conversations and messages with PostgreSQL and Prisma.
   - Deliver messages in real time using the existing Socket.IO infrastructure.
   - Load message history with pagination.
   - Track unread messages and read receipts.
   - Add typing indicators and online presence where appropriate.
   - Enforce conversation membership and message-level authorization on every operation and socket event.
   - Cover persistence, authorization, delivery failures, reconnects, and concurrent membership changes with automated tests.
   - Complete failure handling and final UI/responsive QA.
   - Reuse existing authentication, workspace authorization, PostgreSQL, and Socket.IO; introduce no additional realtime service without a demonstrated need.
2. [ ] Google OAuth login through Supabase Auth.
3. [ ] GitHub OAuth login through Supabase Auth.
4. [ ] GitHub repository integration: connect accounts and repositories, show commits and pull requests, link development activity to tasks, and process webhooks securely.
5. [ ] Email integration beyond existing workspace invitations: robust transactional delivery, notification emails, and due-date reminders.
6. [ ] Issue tracking: issue lifecycle, status, priority, reporter, assignee, comments, activity, search, filtering, and role-authorized links to projects and tasks.

### Stage 2 — Backend infrastructure improvements

7. [ ] Evaluate and add Redis, rate limiting, and background jobs where appropriate. Plan retries, exponential backoff, failed-job handling, dead-letter processing, priorities, concurrency, idempotency, recovery, and scheduled due-date reminders as the use cases justify them. Redis is not currently integrated.

### Stage 3 — Testing, reliability, and security

8. [ ] Expand backend integration and frontend automated coverage; add Playwright browser E2E and multi-user realtime testing; test OAuth, repository integrations, and background workers; perform security/authorization, performance, responsive, and accessibility regression checks.

### Stage 4 — UI polish and responsive QA

9. [ ] Refine the landing page and design system; improve dashboard, workspace, project, task, sprint, issue, authentication, profile, and settings screens; complete loading, empty, and error states; refine light/dark themes and mobile, tablet, and desktop layouts.

### Stage 5 — Docker, CI/CD, and deployment

10. [ ] Add frontend and backend Dockerfiles and Docker Compose, GitHub Actions, production configuration and database migration processes, deployment, logging, monitoring, and final production verification.

## Related documentation

- [README](README.md) — product overview, implemented features, setup, and available commands.
- [Architecture](docs/architecture.md) — system, frontend, backend, realtime, database, authentication, and testing details.
- [Phase 3 manual regression checklist](docs/phase-3-manual-regression.md) — manual quality checks.
