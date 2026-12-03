# Nexora — Product Roadmap

## 1. Product Overview

Nexora is a full-stack project management and team collaboration platform designed to help software teams organize work, manage projects, collaborate with teammates, and track progress.

The platform provides workspace-based collaboration with task management, role-based access control, comments, activity history, in-app notifications, sprint planning, and a project timeline.

## 2. Current Project Status

**Phases 1–4: Functionally completed**

### Completed Product Capabilities

- [x] Supabase authentication: sign up, sign in, sign out, and password recovery.
- [x] Protected Express API with server-side Supabase token verification.
- [x] Workspace creation, listing, and membership management foundations.
- [x] Workspace roles: OWNER, ADMIN, and MEMBER.
- [x] Project creation and management.
- [x] Task creation, editing, deletion, and status management.
- [x] Task priorities and due dates.
- [x] Board, List, Calendar, and Overview views.
- [x] Task search, filtering, sorting, and pagination.
- [x] Workspace labels with custom colors.
- [x] Task assignment to workspace members.
- [x] Workspace invitations with email delivery and acceptance.
- [x] Invitation listing, resend, and revocation.
- [x] Role-based authorization for workspace operations and invitations.
- [x] Task activity history.
- [x] Task comments with author-based editing and deletion permissions.
- [x] Database-backed in-app notifications.
- [x] Assignment, comment, and task update notification triggers.
- [x] Notification unread count and read/unread management.
- [x] Reusable Zod request-body validation across applicable API routes.
- [x] Centralized API response helpers with consistent success and error formats.
- [x] Frontend API clients updated to read standardized error messages with backward-compatible fallbacks.
- [x] Sprint creation, editing, deletion, and lifecycle management.
- [x] Sprint goals, date ranges, and task assignment/removal.
- [x] Task-to-sprint relationship using the existing nullable `Task.sprintId` field.
- [x] Sprint progress calculated from assigned task completion.
- [x] Project Timeline with sprint date bars and task deadline markers.
- [x] Timeline week/month navigation and sprint/task status filters.
- [x] Timeline grouping and progress synchronization with project task data.
- [x] Assignment and removal refresh the shared project task data.
- [x] Task status updates synchronize across Board, List, Sprints, and Timeline.

## 3. Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite |
| Styling | Tailwind CSS |
| Backend | Node.js, Express.js, TypeScript |
| Database | PostgreSQL (Supabase) |
| Authentication | Supabase Auth |
| ORM | Prisma 7 with PostgreSQL driver adapter |
| Validation | Zod |
| Caching / Performance | Planned: Redis (not yet integrated) |
| Testing | Vitest, Supertest |
| Version Control | Git, GitHub |

## 4. Development Roadmap

### Phase 1 — Core Project Management

**Status: Completed**

- [x] Workspace and project management.
- [x] Task CRUD operations.
- [x] Board, List, Calendar, and Overview views.
- [x] Task search and filters.
- [x] Task labels and assignments.
- [x] Priorities and due dates.
- [x] Persistent application selections.

### Phase 2 — Team Collaboration

**Status: Core features completed**

- [x] Workspace invitations and acceptance.
- [x] Workspace role-based access control.
- [x] Invitation listing, resend, and revocation.
- [x] Task comments.
- [x] Task activity history.
- [x] Database-backed notifications.
- [x] Assignment notifications.
- [x] Comment notifications.
- [x] Task update notifications.
- [x] Notification read/unread management.

Future collaboration enhancements:

- [ ] Safe role changes for existing members.
- [ ] Member removal with appropriate ownership safeguards.
- [ ] Real-time task, comment, and notification updates.

### Phase 3 — Reliability and Product Quality

**Status: Core reliability work completed; remaining quality backlog carried into production readiness**

- [x] Add reusable Zod request-body validation and apply it across applicable API routes.
- [x] Standardize API success and error response formats across backend middleware and route handlers.
- [x] Update frontend API clients to read standardized error messages while retaining backward compatibility.
- [x] Add server-side task sorting and pagination for List view.
- [x] Apply task title/description search, status, priority, and due-date filters before pagination, with filtered-result metadata.
- [x] Tighten Bearer token parsing and add unit coverage for malformed authorization headers.
- [x] Add retryable task/notification load errors, accessible loading announcements, submission error feedback, and keyboard focus management for modal dialogs.
- [x] Add visible retry states for workspace, project, member, invitation, label, and comment loading failures.
- [x] Cover supported task sort fields and directions and validate task-list query inputs.
- [x] Document manual responsive, theme, accessibility, and failure-state regression checks.
- [x] Perform a backend authorization/security review; no verified vulnerabilities were reported.

Remaining quality work:

- [ ] Broader keyboard navigation and accessibility audit.
- [ ] Full mobile and responsive layout audit across all screens.
- [ ] Day Mode contrast improvements across cards, buttons, modals, dropdowns, text, borders, and icons.
- [ ] Complete loading, empty, and error-state audit across the application.
- [ ] Add automated browser-based end-to-end tests for important user journeys.
- [ ] Resolve the backend integration-test environment mismatch: configure required test environment variables and bring the dedicated test database schema up to date with the current Prisma migrations. Do not use or reset the production Supabase database.

### Phase 4 — Timeline and Sprint Planning

**Status: Completed**

- [x] Add a project-level Sprint model and Prisma migration.
- [x] Support multiple sprints per project.
- [x] Add sprint names, goals, start dates, and end dates.
- [x] Add PLANNED, ACTIVE, and COMPLETED sprint lifecycle states.
- [x] Build sprint creation, editing, and deletion flows.
- [x] Assign existing project tasks to a sprint.
- [x] Remove tasks from a sprint without deleting the task.
- [x] Enforce that a task and its sprint belong to the same project.
- [x] Keep unfinished tasks unfinished when a sprint is completed.
- [x] Calculate sprint progress from assigned task statuses.
- [x] Build the Project Timeline (Gantt-style) view.
- [x] Display sprint date ranges and task deadline markers.
- [x] Add week/month navigation, Today navigation, and filters.
- [x] Synchronize sprint assignment and task completion with the shared project task data.
- [x] Verify sprint management, task integration, task synchronization, timeline behavior, project switching, and responsive layouts.

### Phase 5 — Production Readiness and Deployment

**Status: Next**

#### Testing and Quality

- [ ] Resolve the backend integration-test environment and schema mismatch.
- [ ] Add end-to-end browser tests for critical user journeys.
- [ ] Complete accessibility and keyboard navigation audits.
- [ ] Complete responsive and mobile layout audits.
- [ ] Resolve remaining Day Mode contrast issues.
- [ ] Review loading, empty, and error states across the application.
- [ ] Run a final authorization and API security review.

#### Performance and Infrastructure

- [ ] Review database indexes and query performance.
- [ ] Add Redis caching where it provides measurable value.
- [ ] Implement API rate limiting.
- [ ] Introduce background jobs where asynchronous processing is needed.
- [ ] Add Dockerfiles for frontend and backend.
- [ ] Add Docker Compose for local development.
- [ ] Set up GitHub Actions for automated builds and tests.
- [ ] Improve structured logging, monitoring, and health checks.

#### Deployment

- [ ] Finalize production environment configuration.
- [ ] Deploy the backend.
- [ ] Deploy the frontend.
- [ ] Configure production CORS, authentication redirect URLs, and environment variables.
- [ ] Apply Prisma migrations safely to the production database.
- [ ] Verify critical user journeys in the deployed environment.
- [ ] Document deployment, rollback, and operational procedures.

### Phase 6 — Issue Tracking

**Status: Planned**

- [ ] Introduce issues as a separate entity from tasks.
- [ ] Support issue title, description, status, and priority.
- [ ] Support issue labels, reporters, and assignees.
- [ ] Add issue comments and activity history.
- [ ] Link related issues and tasks.

### Phase 7 — GitHub Integration

**Status: Planned**

- [ ] Connect workspaces or projects to GitHub repositories.
- [ ] Link tasks and issues to pull requests.
- [ ] Display branch, author, review status, and checks.
- [ ] Receive and verify GitHub webhooks.
- [ ] Record relevant GitHub events in activity history.

### Phase 8 — AI-Powered Features

**Status: Future scope**

- [ ] AI-powered task suggestions.
- [ ] Break down large tasks into smaller subtasks.
- [ ] Generate issue descriptions.
- [ ] Summarize project activity.
- [ ] Generate pull request summaries.
- [ ] Assist with release notes and project documentation.

## 5. Engineering Principles

- Every workspace-scoped operation must verify membership and permissions on the backend.
- Never expose Supabase secrets or database credentials to the frontend.
- Use Prisma migrations for database schema changes.
- Keep business logic organized into feature-based backend modules.
- Use database transactions for operations that must succeed or fail together.
- Validate API input using Zod.
- Write automated tests for important service rules and authorization behavior.
- Run backend tests and frontend/backend production builds after significant changes.
- Update documentation whenever functionality or setup instructions change.

## 6. Immediate Next Steps

The next focus is production readiness, not another large feature set.

1. Fix the dedicated backend integration-test environment without touching production data.
2. Add browser-based end-to-end coverage for authentication, workspace/project selection, task workflows, sprint assignment, and timeline progress.
3. Finish accessibility, responsive, and Day Mode visual audits.
4. Review query performance, security, and operational logging.
5. Deploy the frontend and backend and verify the production environment.

Redis, issue tracking, GitHub integration, and AI-powered features remain future enhancements and should follow a stable, deployed core product.
