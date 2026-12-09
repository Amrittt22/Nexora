# Nexora — Development Plan and Roadmap

## Product scope

Nexora is a full-stack collaboration and project management platform for software teams. The non-AI product scope has a target deadline of **December 31, 2026**. AI functionality remains deferred to the separate AI learning and project roadmap.

## Implemented product functionality

### Authentication

- Supabase email authentication and session management.
- Protected backend APIs using verified Supabase access tokens.
- Password recovery.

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

**Verification recorded December 10, 2026:** `npm run build` in `frontend` passed, including TypeScript compilation; `npm test` passed (15 tests); and `git diff --check` passed. Production landing renders were inspected at desktop and narrow mobile widths. Authenticated dropdown interactions were not verified in a live signed-in browser session. Vite reported a chunk-size warning. These checks do not represent full browser testing.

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

## Remaining roadmap

### Stage 1 — Remaining product features

1. **GitHub repository integration — immediate next milestone**
   - Connect GitHub accounts and repositories to Nexora projects.
   - Display repository commits.
   - Display pull requests and their status.
   - Link commits and pull requests to Nexora tasks.
   - Show repository activity inside projects.
   - Handle GitHub webhooks securely.
2. **Email integration**
   - Expand the existing workspace invitation email support with robust transactional delivery.
   - Add notification emails and due-date reminders.
3. **Google OAuth login through Supabase Auth.**
4. **GitHub OAuth login through Supabase Auth.**
5. **Issue tracking**
   - Issue CRUD and lifecycle; status, priority, reporter, and assignee.
   - Issue comments and activity, search and filtering.
   - Link issues to projects and tasks with role-based authorization.

### Stage 2 — Backend infrastructure

- Redis integration and appropriate caching.
- API rate limiting.
- Background job processing, retry and exponential backoff, failed-job handling, and a dead-letter queue.
- Job priorities and concurrency controls.
- Idempotency and recovery.
- Scheduled jobs for due-date reminders.

### Stage 3 — Testing and reliability

- Complete backend integration coverage.
- Frontend automated tests.
- Playwright E2E infrastructure and multi-user realtime testing.
- OAuth and GitHub integration tests.
- Background worker tests.
- Security and authorization audit.
- Performance testing.
- Responsive and accessibility regression testing.

### Stage 4 — UI polish

- **Profile Picture Management — planned next frontend feature, before Nexora Chat frontend development.** Integrate Supabase Storage; support upload, replacement, and removal; persist the avatar URL on the user profile (the current Prisma `User` model has no avatar field, so profile persistence must be implemented); validate file type and size; restrict uploads to the authenticated user's own picture; synchronize avatar changes throughout the app without logout; handle loading, upload failure, and image-loading fallback states; reuse the shared Avatar component. No upload capability is currently implemented.
- Landing page redesign and a consistent design system.
- Dashboard, workspace, and project screens.
- Task, sprint, and issue screens.
- Authentication, profile, and settings.
- Complete loading, empty, and error states.
- Light/dark theme refinement.
- Mobile, tablet, and desktop refinement.

### Stage 5 — Docker, CI/CD, and deployment

- Frontend and backend Dockerfiles and Docker Compose.
- GitHub Actions.
- Production environment configuration and database migration process.
- Deployment.
- Logging and monitoring.
- Final documentation and production verification.

## Related documentation

- [README](README.md) — product overview, implemented features, setup, and available commands.
- [Architecture](docs/architecture.md) — system, frontend, backend, realtime, database, authentication, and testing details.
- [Phase 3 manual regression checklist](docs/phase-3-manual-regression.md) — manual quality checks.
