- Use pnpm.
- The frontend's visual design system (colour tokens, typography, the status-icon vocabulary,
  layout and stylesheet conventions) lives in [`DESIGN.md`](./DESIGN.md). It's the source of
  truth for how the dashboard should look — consult it before styling anything new, and keep
  it updated when the design changes.

- `src/` has four folders, and imports between them only go in these directions.
  `src/imports.test.ts` enforces them, type-only imports included; keep both in step.

  | Folder | Holds | May import from |
  |---|---|---|
  | `src/shared` | API types and constants used on both sides | nothing else in `src/` |
  | `src/backend` | OpenSpec data and the `/api` routes, independent of any host | `shared` |
  | `src/cli` | the command line, the HTTP server and the static files | `backend`, `shared` |
  | `src/web` | the React app | `shared` |
