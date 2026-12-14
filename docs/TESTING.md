# Frontend Testing and Verification

Use this guide to choose checks for web changes. The
[architecture guide](ARCHITECTURE.md) describes source boundaries, and the
[design guide](DESIGN.md) describes interface behavior. This page shows how to
verify both.

## Local requirements and commands

CI runs on Node.js 24 and installs the versions recorded in the npm lockfile.
Use the same Node version locally when possible, then run `npm ci` from
`lms-cn-web/`.

| Command | What it checks | Notes |
|---|---|---|
| `npm run lint` | ESLint and the configured Next.js rules | Required by CI. |
| `npm run lint:fast` | Fast Oxlint pass | Useful during iteration; it does not replace ESLint in CI. |
| `npm run typecheck` | TypeScript without emitting files | Required by CI. |
| `npm run build` | Production Next.js build and route typing | Required by CI. |
| `npm run typegen` | Next.js route types | Run after route-structure changes when generated route types are stale. |
| `npm run test:e2e` | Playwright browser journeys | Requires a running web server on Windows and an installed browser. |
| `npm run test:e2e:install` | Installs Playwright Chromium | One-time setup for the default local browser. |

There is no separate unit-test command in `package.json`. Browser tests live
in `tests/e2e/`. Update this guide if the project adds a component or unit
test runner.

## Running Playwright

Playwright uses `http://127.0.0.1:3000` by default. On Windows, the config does
not start the server automatically. Keep this running in one terminal:

```powershell
npm run dev -- --hostname 127.0.0.1
```

Then run the suite from another terminal:

```powershell
npm run test:e2e
```

Install the default Chromium binary once with `npm run test:e2e:install`. If
Microsoft Edge is already installed, it can be used for local runs without
changing project configuration:

```powershell
$env:PLAYWRIGHT_BROWSER_CHANNEL = "msedge"
npm run test:e2e
```

The Playwright project remains named `chromium` because the project definition
is shared; `PLAYWRIGHT_BROWSER_CHANNEL` selects the installed browser channel.
CI installs and uses Playwright Chromium.

To use a different port, set `PLAYWRIGHT_PORT` to the same port used by the
server. The Playwright config starts a development server automatically on
non-Windows local platforms. In CI it starts the built standalone server and
expects the static assets copied by the workflow.

## Journey coverage

`tests/e2e/auth.spec.ts` currently covers these user-visible contracts:

| Journey | Evidence exercised |
|---|---|
| Protected route access | Unauthenticated visitors are sent to login. |
| Session recovery and logout | Mocked API cases cover a temporary refresh outage with fail-closed UI and retry, confirmed logout, and logout failure followed by a successful retry. |
| Login and password change | Login errors hide backend diagnostics; password confirmation is validated before submission. |
| Small screens and keyboard | Wide tables remain keyboard-scrollable; login avoids horizontal overflow; mobile navigation traps and restores focus. |
| Examination flow | Timer announcements, question navigation, and keyboard date selection remain usable. |
| Learning material | A restored student session loads the reading view and leaving a material cancels its pending image preview. |
| School leadership navigation | Principal workspace links render and desktop navigation can collapse and expand. |
| Admin user management | The directory editor submits synthetic user fields, maps a duplicate-username response to its field, leaves an empty optional password out of the request, and confirms linked-account deletion is refused while an unlinked synthetic account can be deleted once. |

`tests/e2e/workbooks-academics.spec.ts` covers workbook transfer and academic
administration:

| Journey | Evidence exercised |
|---|---|
| Account workbook | Template and export download; a rejected preview blocks import; a corrected file imports; both preview and import send a multipart file. |
| Course workbook | A teacher uploads a course workbook as a multipart file and sees the draft summary. |
| Academic structure | A subject is added, a record still in use is refused and kept, and an unused one is deleted. |
| Course members | Superadmin and admin can read the assigned teachers and the active student roster derived from each student's current class placement; student roster edits are handled through user placement. |
| Academic breadcrumb | The default curriculum view and its breadcrumb agree. |

`tests/e2e/schedules.spec.ts` checks the manager's weekly schedule form against
synthetic course membership and verifies that a teacher sees their schedule
without manager controls. API conflict, holiday, override, and membership
rules are exercised separately by the API unit and opt-in MySQL workflow
tests.

`tests/e2e/breadcrumbs.spec.ts` covers role-aware parents on exam detail and
receipt routes.

The material journey does not cover teacher authoring.
There are also no dedicated Playwright journeys yet for assignment creation,
student submission and revision, rubric grading, formative quiz authoring and
attempt review, announcement scheduling, calendar events, course workbook
export, or teacher learning insights. These flows need role-specific browser
coverage. Because this suite stubs API responses, it also cannot establish the
course-scope, scoring, or all-or-nothing workbook contracts. Check the API's
own test evidence and [daily-learning contract](../../lms-cn-api/docs/DAILY_LEARNING.md)
when those backend behaviors change. The [web learning guide](LEARNING_EXPERIENCE.md)
describes the user-facing behavior these browser journeys should protect.

The tests stub API routes with synthetic responses. They exercise how routes,
providers, and UI work together in a browser. They do not check a live API or
database, real accounts, every role-policy branch, or a production deployment.

## CI and diagnostic artifacts

`.github/workflows/ci.yml` runs on pull requests, pushes to `main`, merge-group
checks, and manual dispatch. Its order is dependency installation, lint,
typecheck, production build, standalone asset preparation, Playwright Chromium
installation, and browser E2E. It does not deploy the application. On failure,
the workflow uploads `test-results/` and `playwright-report/` as a short-lived
diagnostic artifact. Locally, Playwright writes traces and failure screenshots
under `test-results/` and the HTML report under `playwright-report/`.

## Selecting evidence for a change

| Change | Useful checks | Additional evidence still needed |
|---|---|---|
| Route or layout | `npm run typegen`, `npm run typecheck`, `npm run build`, relevant E2E journey | Manual route and navigation review for affected roles. |
| API service, query, or session behavior | `npm run typecheck` and a focused E2E test with success and failure responses | API contract and authorization checks in `lms-cn-api/`. |
| Daily-learning authoring, submissions, quizzes, and workbook transfer | `npm run lint`, `npm run typecheck`, and role-specific E2E journeys | API integration checks for course scope, scoring, workbook validation, and atomic imports. |
| Shared controls, forms, or dialogs | `npm run lint`, `npm run typecheck`, keyboard/responsive E2E where available | Visual review at narrow and wide layouts; assistive-technology review where needed. |
| Skeleton or loading transitions | Relevant E2E route journey and `npm run build` | Confirm the loading shape against the rendered page and reduced-motion behavior. |
| Styling or design tokens | `npm run lint` and `npm run build` | Visual and contrast review; automated checks do not establish visual quality or WCAG conformance. |

For manual review, use synthetic or approved development data. Do not capture
student identities, exam content, answers, credentials, or production responses
in screenshots or traces. See the workspace
[implementation status](../../docs/IMPLEMENTATION_STATUS.md) for target-device
and release evidence that browser tests cannot establish.
