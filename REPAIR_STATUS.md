# Cortex repair status

This branch is a tested repair draft, not a completed production migration.

## Implemented

- Apply the documented Rest/Low/Moderate/High limits (0/1/2/3 regular tasks), retaining approved anchors and approval order.
- Save task completion immediately and offer Undo after a successful save. Completing a second task no longer cancels persistence of the previous task.
- Do not show successful completion or pinning after a failed API response.
- Exit the loading state on refresh failure and show a quiet stale-data message.
- Preserve the user's expanded flex-event selection across refreshes.
- Require the server API key for capacity and task mutations, with no localhost/referer authentication bypass.
- Scope task mutations to the configured owner and reject unknown actions.
- Match browser origins exactly; reject forged referers and lookalike domains.
- Remove the tracked environment file from this branch. Historical copies and tracked build artifacts remain; removal does not revoke credentials.

## Deployment blockers

1. Rotate exposed server credentials and update the existing deployments and Shortcuts. Never put the service key or shared API key in browser code.
2. Add private authentication to both apps. The current Cortex browser does not supply the API key; task mutations will return 401. This draft deliberately does not weaken authentication to make them work.
3. Migrate direct browser database access to authenticated owner access and apply restrictive row policies together. The live tasks and Capacity tables are marked UNRESTRICTED. Enabling RLS alone would interrupt both current clients.
4. Protect calendar reads: the current calendar API returns the configured owner's events without authenticating the caller. CORS does not provide authentication.
5. Verify Prefrontal capture, approval, capacity changes, completion and undo against the same private workspace, including persistence after reload and Pacific date rollover.

## Validation

- npm test (10 tests: capacity boundaries, anchors/order, invalid capacity, production/development origins, unauthenticated mutation rejection)
- npm run lint
- TypeScript: node_modules/.bin/tsc --noEmit
- Production compilation: npm run build -- --webpack, using placeholder Supabase settings, not production credentials

Production data access, credential validity, and browser interactions are not covered by these local checks.
