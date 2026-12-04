# Citra Negara LMS Web

The complete frontend guidance is in [AGENTS.md](./AGENTS.md).

@AGENTS.md

Important references:

- Workspace rules: [../AGENTS.md](../AGENTS.md)
- Frontend documentation map: [docs/INDEX.md](./docs/INDEX.md)
- Architecture: [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md)
- UI/UX rules: [docs/DESIGN.md](./docs/DESIGN.md)
- Daily learning workflows:
  [docs/LEARNING_EXPERIENCE.md](./docs/LEARNING_EXPERIENCE.md)
- Workflow: [../docs/DEVELOPMENT.md](../docs/DEVELOPMENT.md)

Summary:

- Next.js 16 App Router + React 19 + TypeScript.
- Server Components by default; client components only when required.
- Feature-based modules with centralized services and shared design primitives.
- Daily course learning is central; official school exams remain a separate workflow.
- Six school roles with distinct dashboard and governance workspaces.
- Citra Negara LMS scope only; no speculative SaaS or superadmin platform.
- Do not hardcode design values or call APIs directly from components.
- Before handoff: follow the CI/E2E gate in `AGENTS.md`; report failed,
  skipped, or unavailable checks as not verified. Never commit or push.
