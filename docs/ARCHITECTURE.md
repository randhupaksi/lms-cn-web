# Citra Negara LMS Web Architecture

The [frontend documentation index](INDEX.md) links the design and source
ownership guides. For test coverage and verification limits, see
[Frontend Testing](TESTING.md).

The web app uses Next.js App Router and feature-based domain modules. It serves
one school; the architecture does not add multi-tenant or SaaS abstractions.

```text
src/
├── app/          # Next.js routes, layouts, metadata, error boundaries, global CSS
├── assets/       # imported static assets
├── components/   # reusable business-agnostic UI
├── config/       # runtime-safe public configuration
├── features/     # isolated business domains
├── hooks/        # reusable business-agnostic hooks
├── lib/          # pure utilities and helpers
├── providers/    # client-side application providers
├── services/     # API client and integrations
├── types/        # shared transport and primitive types
└── ...
```

## Dependency rules

- `app` owns route segments and route-level composition only.
- A feature owns its domain components, hooks, schemas, services, and types.
- Cross-domain workspaces may import another feature only through its public
  `index.ts` entrypoint. Private components, hooks, and implementation files
  must not be imported across feature boundaries.
- Shared components and hooks remain business-agnostic.
- API calls go through `services/api`; pages do not call Axios directly.
- Runtime configuration is read through `config` and uses `NEXT_PUBLIC_` only
  for values that are safe to expose to browsers.
- Server Components are the default. Add `"use client"` only for browser APIs,
  event handlers, React Query, or a client-only dependency.

## Naming

Use kebab-case for file names, PascalCase for React components, camelCase for
functions and variables, and `use`-prefixed names for hooks. Keep API DTO types
separate from UI view models when their responsibilities diverge.

## Quality gates

Run `npm run lint` for the Next.js Core Web Vitals and TypeScript rules,
`npm run lint:fast` for a fast local pass, `npm run typecheck` for TypeScript,
and `npm run build` before handing off a significant frontend change.

## Implemented feature shape

```text
app/(protected)/   # route composition and role-facing pages
features/<domain>/ # React Query hooks and cache ownership
services/          # typed HTTP contracts per API domain
types/             # shared transport contracts
components/        # business-agnostic shell and access presentation
```

Only add folders when the domain needs them. Avoid empty abstractions.

Implemented feature modules are `auth`, `users`, `academics`, `schedules`, `questions`,
`exams`, `attempts`, `results`, `audit`, `monitoring`, `materials`,
`assignments`, `learning`, `practice`, `analytics`, and `governance`. Grading
workflows are owned by the results and exam features where the UI consumes
them; the API retains the grading domain and all score calculations. See the
source directory's [feature guide](../src/features/README.md) for ownership
rules.

## Route map

`src/app` maps public and protected URLs to feature workspaces. Route groups in
parentheses organize layouts without changing the browser URL.

| Route family | Main responsibility |
|---|---|
| `/` and `/login` | The public landing page introduces the learning flow at `/`; login and its route-level loading state are public at `/login`. |
| `/dashboard` | Role-selected dashboard, owned by `features/analytics`. |
| `/admin/academics`; `/admin/users`, `/principal/users`, `/superadmin/users` | Academic structure and account-access workspaces. |
| `/admin/schedules`; `/teacher/schedule` | Academic managers maintain course teaching plans and date changes; teachers read their own effective schedule. |
| `/teacher/exams`, `/teacher/exams/[examId]` | Exam setup, contextual question authoring and course-scoped question selection. |
| `/curriculum/exams`, `/principal/exams`, `/superadmin/exams`; their `calendar`, `quality`, and `reports` routes | School coordination and governance workspaces. Principal and superadmin also have `settings`; principal and superadmin have account workspaces above. |
| `/student/exams`, `/student/attempts/[attemptId]`, `/student/receipts/[attemptId]` | Exam discovery, focused attempt, and submission receipt. |
| `/student/materials`, `/teacher/materials`; `/student/assignments`, `/teacher/assignments` | Reading, course materials, submissions, rubrics, and teacher feedback. |
| `/student/practice`, `/teacher/practice` | Formative quizzes, student attempts, answer review, and teacher authoring. |
| `/student/announcements`, `/teacher/announcements`; `/student/calendar` | Course notices and the student learning calendar. |
| `/teacher/learning-insights` | Aggregate progress for courses assigned to the teacher. |
| `/student/results`, `/teacher/results` | Student results and staff result review/publication. |
| `/admin/monitoring`, `/teacher/monitoring`, `/admin/audit` | Exam monitoring and administrative audit history. |

For the current route and navigation inventory, check the files under
`src/app/(protected)/` and the role-aware entries in
`src/components/app-navigation.ts`. A role-scoped URL in the web app does
not change the API's authority over access.

## Providers and session/data flow

`src/app/layout.tsx` installs `AppProviders`, which creates one TanStack Query
client and composes tooltip, toast, school-profile, and auth providers. A route
composes the feature UI; its hook owns query keys and server-state mutations;
the domain service calls the centralized Axios client; `src/types/` describes
the shared transport contract.

```text
App Router page → feature workspace → feature hook → domain service
                → centralized Axios client → /api/v1 → API
```

On mount, the auth provider uses the refresh cookie to restore a session. The
access token stays in memory, where the Axios request interceptor attaches it
to requests. A shared refresh promise prevents simultaneous unauthorized
requests from rotating the cookie independently. After a successful refresh,
the interceptor retries the original request once. If refresh cannot be
verified, the provider clears local access and cached protected data, then
shows a retry state without clearing the server refresh cookie on a temporary
failure. A definitive 401 requires a new login.

Logout locks access locally before requesting server revocation. The UI reports
logout complete only after the API confirms it. A temporary failure keeps the
tab locked and exposes a retry action; a small session-storage marker prevents
that tab from restoring permissions after reload until revocation succeeds or
the API confirms that the session is already invalid. See the API
[refresh and logout contract](../../lms-cn-api/docs/API_CONTRACTS.md#refresh-and-logout-recovery).

## Loading and navigation transitions

`src/app/login/loading.tsx` renders the full split login-page skeleton. The
protected layout renders an `AppShellSkeleton` while restoring authentication
and during detected internal route transitions; that shell includes the
sidebar, top bar, and a destination-shaped page skeleton. The sidebar skeleton
uses the saved desktop collapsed preference. The preference is stored in
`localStorage`; the mobile drawer's open state is temporary and is not carried
between routes or reloads.

`ProtectedRouteSkeleton` maps distinct workspaces such as dashboards, user
access, governance, reading, exam setup, and the active exam to dedicated
patterns. Similar table and collection pages intentionally share a pattern.
Unmapped protected routes use a collection fallback, so a new route with a
different page structure needs its own skeleton mapping. Skeleton regions
announce one loading status and hide their decorative blocks from assistive
technology. Data fetching that starts after the shell is mounted may show a
feature-level loading state owned by its query hook.

`src/app/error.tsx` owns the route-level recovery screen. Feature-level API
errors remain in their feature workspace so users can retry or continue the
current task without replacing the application shell.

## Authentication boundary

The API expires the server-side session 24 hours after login; refresh-token
rotation does not extend it. The client handles transport retries and session
invalidation in `src/services/api/client.ts` and
`src/providers/auth-provider.tsx`. Feature hooks should not implement their own
refresh flow.
Frontend role boundaries are presentation safeguards only; every sensitive
decision remains enforced by the API.

## Exam workspace

The active attempt route uses a focused layout. Countdown display is anchored
to `server_time` and `deadline_at`, answer mutations carry unique idempotency
keys, and saved answers are rehydrated from the API. Correct-answer data is not
part of any student-facing type.

## LMS and operations workspaces

School governance lives in `features/governance`, exported through its public
entrypoint. It owns React Query keys and consumes typed `governance.service`
contracts for command overview, readiness, quality, calendar, reports and
settings. Protected account management remains in `features/users`.
Role routes and navigation are composed in the protected application shell.
Governance workspaces give `superadmin`, `principal`, and `curriculum`
different capabilities. The calendar reads published exam schedules. These
frontend checks shape the presentation; the API enforces role, ownership, and
mutation rules.
A school-profile provider supplies the public whitelisted branding/support
contract to the shell and login.

Materials, assignments, learning, practice, monitoring, analytics, and audit
follow the same data flow as the examination modules: route composition calls
a feature-owned React Query hook, which calls a typed service contract.
Student routes request enrolled/published resources; the API remains
responsible for every ownership and role decision. The [learning experience
guide](LEARNING_EXPERIENCE.md) maps the added course workflows and their UI
boundaries.

Shared loading, empty, error, and metric presentation live in
`src/components/`. Domain-specific forms, polling, mutations, and cache keys
stay in `src/features/<domain>/`. This keeps page files focused on role-facing
composition while avoiding a generic feature framework.

Use the [design system](DESIGN.md) for visual and interaction guidance. The
[Frontend Testing](TESTING.md) guide helps choose checks for route, state, and
interface changes.

## Application shell and responsive navigation

`src/components/app-shell.tsx` owns the protected workspace shell, role-aware
navigation, account actions, and page chrome. The top-bar toggle collapses or
expands the sidebar on desktop and opens or closes it as a modal drawer on
mobile. Mobile navigation manages focus and hides a closed drawer from keyboard
navigation. Role decisions remain in the API; route guards are a user
experience boundary.
