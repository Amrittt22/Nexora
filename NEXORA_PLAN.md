# Nexora — Development Plan and Roadmap

## Product scope

Nexora is a full-stack project management and team collaboration platform for teams that need to organize work across workspaces and projects, coordinate tasks, and track delivery progress. The non-AI product scope has a target deadline of **December 31, 2026**. AI features are outside this roadmap.

## Current status

### Phase 1 — Core Project Management — Completed

- Workspace and project management.
- Task management and organization, including status, priority, due dates, Board, List, Calendar and Overview views.
- Task search, filtering, sorting, pagination, labels and assignees.

### Phase 2 — Team Collaboration — Completed

- Workspace roles and membership (OWNER, ADMIN, MEMBER).
- Invitation lifecycle: create, accept, list, resend and revoke.
- Task assignment, labels, comments and task activity history.
- Database-backed notifications, including unread count and read management.

### Phase 3 — Reliability and Product Quality — Completed

- Centralized API error handling and standardized API responses.
- Reusable Zod request validation on applicable routes.
- Server-side task filtering, sorting and pagination.
- Supabase authentication and protected API improvements.
- Frontend error feedback, retry states, keyboard-operable modal behavior and accessibility improvements.

### Phase 4 — Timeline and Sprint Planning — Completed

- Project-level sprint management and sprint lifecycle.
- Task-to-sprint assignment and sprint progress tracking.
- Gantt-style project timeline with sprint date ranges, task due dates, navigation and filters.

### Architecture Refactoring — Completed

- Feature-based frontend organization.
- Reusable UI components extracted for layout, dialogs, workspace and task flows.
- Frontend hooks and services separated from view components.
- Backend task relation handling and shared task utilities extracted.
- Workspace invitation routes separated.
- Oversized files reduced while preserving the existing behavior.

### Real-time Collaboration — In Progress

Completed:

- Live task change events.
- Live comment change events.

Pending:

- Live notification synchronization.
- Live unread notification count synchronization.
- Online member presence.
- Live project and sprint changes.
- Reconnection and resynchronization for missed changes.
- Simultaneous-edit conflict handling.

Socket.IO currently signals task and comment changes to authorized workspace rooms. The frontend responds by reloading the relevant data through REST APIs. PostgreSQL and the REST API remain the source of truth.

## Upcoming product features

Work in this order:

1. **Complete real-time collaboration:** notifications and unread counts, presence, project and sprint changes, reconnection resynchronization, and simultaneous-edit handling.
2. **GitHub repository integration:** connect repositories to Nexora projects; display commits and pull requests; link them to tasks; show project repository activity.
3. **Email integration:** workspace invitation emails, notification emails, due-date reminders, and transactional emails.
4. **Google OAuth login.**
5. **GitHub OAuth login.**
6. **Issue tracking:** issue CRUD and lifecycle; status, priority and assignment; comments and activity; search and filtering; project/task linking; role-based authorization.

## Backend infrastructure — Planned

- Redis integration and useful application caching.
- API rate limiting.
- Background job processing, retry with exponential backoff, failed-job handling and dead-letter queues.
- Job priorities and concurrency controls.
- Idempotency and worker recovery.
- Scheduled jobs, including due-date reminders.

## Testing and reliability — Planned

- Complete backend integration-test environment and database migration alignment.
- Frontend automated testing and end-to-end testing.
- Real-time and OAuth testing.
- Background worker testing.
- Security and authorization audit.
- Performance testing.
- Accessibility and responsive regression testing.

Current automated coverage is limited. The backend has Vitest unit tests and Supertest integration tests covering authentication middleware, task/sprint schemas and sorting, invitation authorization, and comment, notification and RBAC flows. The integration tests have known test-environment configuration and database-migration alignment issues; do not treat the full integration suite as passing. The frontend has a Vitest config and a timeline grouping test file, but no frontend test script or installed Vitest dependency is declared in its package manifest. Neither complete frontend test coverage nor end-to-end coverage is present.

## UI polish and deployment — Planned

- Landing page redesign and a consistent design system.
- Dashboard, workspace, project, task, sprint and issue UI polish.
- Authentication and settings polish.
- Complete loading, empty and error states.
- Light and dark themes.
- Responsive mobile, tablet and desktop layouts.
- Docker and Docker Compose.
- GitHub Actions CI/CD.
- Production environment configuration and frontend/backend deployment.
- Production logging and error monitoring.
- Documentation and production verification.

## Related documentation

- [README](README.md) — product overview, implemented features, setup and available commands.
- [Architecture](docs/architecture.md) — system, frontend, backend, real-time, database, auth and testing details.
- [Phase 3 manual regression checklist](docs/phase-3-manual-regression.md) — manual quality checks.
