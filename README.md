# Citra Negara LMS Web

The Citra Negara LMS web app is built with the Next.js App Router.

It supports role-aware sign-in and workflows for academic administration,
official exams, grading and results, monitoring, and role-based dashboards. Its
daily-learning area includes structured course materials, assignments with
optional rubrics, formative quizzes kept separate from official exams, course
announcements and a learning calendar, teacher progress summaries, and styled
XLSX template, import, and export flows. Routes and route-level boundaries live
in `src/app`. Each product domain owns its interface and state under
`src/features`.

Start with the [frontend documentation index](docs/INDEX.md). The
[architecture guide](docs/ARCHITECTURE.md) explains routes, dependencies,
providers, and session flow. The [design guide](docs/DESIGN.md) covers visual
tokens, responsive behavior, loading states, and accessibility. The
[daily-learning guide](docs/LEARNING_EXPERIENCE.md) describes the material,
assignment, practice, announcement, calendar, and workbook workflows. The
[testing guide](docs/TESTING.md) lists local checks, Playwright setup, covered
journeys, and the limits of automated verification. For current product scope
and outstanding release gates, see
[implementation status](../docs/IMPLEMENTATION_STATUS.md).

The application supports six school roles: superadmin, principal, curriculum,
admin, teacher, and student. The API remains authoritative for every access
and ownership decision.

## Verification

Install dependencies with `npm ci`, then run `npm run lint`,
`npm run typecheck`, and `npm run build`. Install Chromium once with
`npm run test:e2e:install` before running the browser suite. Check selection,
platform requirements, and covered journeys in the
[testing guide](docs/TESTING.md).

On Windows, keep `npm run dev` running in one terminal and run
`npm run test:e2e` in another. On CI and other local platforms, Playwright
starts the appropriate Next.js server automatically. The Playwright
configuration targets Chromium. E2E tests use synthetic API responses and do
not access student or production data. Build configuration and the public API
base URL are described in the [operations runbook](../lms-cn-api/docs/OPERATIONS.md).

For local verification with Microsoft Edge already installed, set
`PLAYWRIGHT_BROWSER_CHANNEL=msedge`. Set `PLAYWRIGHT_PORT` when using a server
port other than 3000, and start the local server on that same port.
