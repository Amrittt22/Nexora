# Phase 3 Manual Regression Checklist

The frontend has no automated browser-test runner. Use this checklist with a
local development build and a test account containing a workspace, project,
tasks, labels, members, notifications, and comments.

## Run prerequisites

- [ ] Start the frontend and backend using the repository's development scripts.
- [ ] Confirm the backend test configuration targets only local `devflow_test`;
      the backend test guard refuses other hosts or database names.
- [ ] Use a non-production account and test data.

## Viewport and theme matrix

The authenticated application currently runs in Night mode. Run the responsive checks at each width in that supported theme.

| Width | Night |
|---:|:---:|
| 375 px | [ ] |
| 390 px | [ ] |
| 768 px | [ ] |
| 1366 px | [ ] |
| 1920 px | [ ] |

At each viewport:

- [ ] Confirm the document has no unintended horizontal overflow.
- [ ] Switch between Overview, List, Board, Calendar, Members, and Settings.
- [ ] Confirm long task titles, labels, member details, and settings values wrap
      or truncate within their intended containers.
- [ ] Open a task form and verify inputs, buttons, and the modal fit and remain
      usable; verify vertical scrolling when content exceeds the viewport.

## Notifications

- [ ] Open and close the dropdown with the notification trigger.
- [ ] Confirm the dropdown remains within the viewport and above surrounding
      content; verify the notification list scrolls vertically when needed.
- [ ] Verify long notification text wraps and individual notifications remain
      clickable.
- [ ] Mark one notification read and use “mark all as read”; confirm the unread
      count updates.
- [ ] Trigger a load failure and verify the error and Retry action are usable.

## Tasks and collaboration

- [ ] Search task title and description; combine search with status, priority,
      and due-date filters.
- [ ] Change sort field and direction; paginate and change page size.
- [ ] Change task status from the Board and edit task details from each view.
- [ ] Open task activity and comments; retry load failures, add/edit/delete a
      comment, and verify visible action errors.
- [ ] Create and select a label and assign workspace members to a task.
- [ ] As an owner, change a member role and remove a non-owner; verify the
      workspace owner cannot be changed or removed. Verify admin restrictions.
- [ ] Open invitation history, resend/revoke an invitation, and verify errors
      have a retry path when loading fails.

## Settings, forms, and keyboard access

- [ ] Confirm the authenticated application is displayed in its supported
      Night theme.
- [ ] Check account/workspace settings values, labels, and controls at mobile
      widths.
- [ ] Tab through navigation, notification controls, settings, and forms; verify
      visible focus and that controls have accessible names.
- [ ] Open a modal, use Escape to close it, and verify focus returns to its
      trigger. Confirm focus stays within the open modal.
- [ ] Submit invalid and valid forms; confirm fields remain usable and errors
      are announced without losing entered values.

## Automated checks

- [ ] Run `npm run build` in `frontend`.
- [ ] Run `npm test` in `frontend` (Node test runner; 15 tests in three `.mjs` files).
- [ ] Run `npm run build` in `backend`.
- [ ] Run `npm test` in `backend`; integration tests require `backend/.env.test`
      to point to a local `devflow_test` database.

## Workspace switcher

- [ ] Open and close the workspace switcher.
- [ ] Verify the entire switcher button is clickable, including avatar, workspace name, metadata, and chevron.
- [ ] Switch between multiple workspaces and verify the selected workspace and displayed data update correctly.
- [ ] Verify the chevron rotates when the menu opens.
- [ ] Verify outside-click dismissal.
- [ ] Verify Escape closes the menu.
- [ ] Verify Arrow Up/Down navigation.
- [ ] Verify Home/End navigation.
- [ ] Verify visible keyboard focus indicators.
- [ ] Verify the menu remains within the viewport on mobile.

## Account and profile dropdowns

- [ ] Open and close the sidebar account dropdown.
- [ ] Open and close the header profile dropdown.
- [ ] Verify outside-click and Escape dismissal.
- [ ] Verify dropdown positioning and viewport boundaries.
- [ ] Verify triggers and icons are keyboard accessible and clickable.

## Shared avatar components

- [ ] Verify workspace and project icons render correctly.
- [ ] Verify user avatars render correctly when an image URL is available.
- [ ] Verify neutral initials fallbacks when no image URL is available.
- [ ] Verify long names and missing user information do not break avatar rendering.
- [ ] Verify illustrative landing page avatars display correctly.

Actual profile picture upload, replacement, and removal must be tested after Supabase Storage integration is implemented.

### Profile Picture Management — pending, not currently executable

- [ ] Upload valid JPG, PNG, and WebP images.
- [ ] Reject unsupported file formats.
- [ ] Reject files exceeding the configured size limit.
- [ ] Replace an existing profile picture.
- [ ] Remove a profile picture and verify initials fallback.
- [ ] Verify avatar updates across the application without logging out.
- [ ] Verify users cannot modify another user's profile picture.
- [ ] Verify upload failure and image-loading states.
