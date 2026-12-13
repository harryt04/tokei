# AGENTS.md — Tokei Codebase Guide

This file is intended for agentic coding agents working in this repository.

## Project Overview

Tokei is a **Next.js 16 / TypeScript** web application using the App Router. It is a routine/timer management tool. Key infrastructure:

- **Auth**: Better Auth (`better-auth`)
- **Database**: Postgres via Drizzle and postgres.js
- **UI**: UI SDK wrappers + Tailwind CSS 4 on React 19
- **Analytics**: Vercel Web Analytics and Speed Insights
- **Forms**: react-hook-form + Zod

---

## Commands

### Development

```bash
pnpm run dev        # Start dev server
pnpm run build      # Production build
pnpm run start      # Serve production build
```

### Linting & Formatting

```bash
pnpm run lint       # ESLint
pnpm run prettify   # Prettier (writes in place)
**PR gate**: All PRs must pass `pnpm run ci` (prettier+tsc+jest); lint separate. See `.github/workflows/ci.yml`.
```

ESLint config lives in `.eslintrc.js`. ESLint is skipped during builds — run it separately before committing. Always run `pnpm run prettify` after editing `.ts`/`.tsx` files.

### Testing

```bash
pnpm run test                        # Run all Jest unit tests
pnpm run test:watch              # Jest in watch mode
pnpm test __tests__/lib/utils    # Run a single test file
pnpm test -t "test name"         # Run tests matching a name pattern
pnpm run test:e2e                # Playwright end-to-end tests
pnpm run test:e2e:ui             # Playwright with interactive UI
```

Unit tests live in `__tests__/` (mirrors the source tree). E2E tests live in `e2e/`. Jest is configured in `jest.config.ts`; Playwright in `playwright.config.ts`.

### Utilities

```bash
pnpm db:generate    # Generate a migration after a schema change
pnpm db:migrate     # Apply pending migrations
```

---

## Project Structure

```
__tests__/        # Jest unit tests (mirrors source layout)
e2e/              # Playwright end-to-end tests
app/              # Next.js App Router: pages, layouts, API routes
  api/            # Route handlers (GET/POST/DELETE)
actions/          # Next.js Server Actions
components/
  custom/         # Application-specific components
  custom/routine/ # Sub-components for the routine view
  ui/             # Styled UI SDK wrappers
hooks/            # Custom React hooks (all state management lives here)
lib/              # Shared utilities and server-side singletons
models/           # TypeScript types for domain entities
providers/        # React context providers (theme and agent bridge)
public/           # Static assets
```

---

## Code Style

### Formatter: Prettier (`prettier.config.js`)

- **No semicolons** (`semi: false`)
- **Single quotes** (`singleQuote: true`)
- **Trailing commas** everywhere (`trailingComma: 'all'`)
- Tailwind classes auto-sorted via `prettier-plugin-tailwindcss`

### TypeScript

- `strict: true` but `noImplicitAny: false` — `any` is permitted and used freely
- `strictNullChecks: true` — null/undefined must be handled
- Path alias `@/` resolves to the repo root (e.g., `@/lib/utils`, `@/models`)
- Use plain `type` aliases for domain types — no classes, no Zod schemas in `models/`
- Inline prop types are preferred: `({ routine }: { routine: Routine })`

### ESLint (`.eslintrc.js`) — notably disabled rules

- `@typescript-eslint/no-explicit-any` — `any` is allowed
- `@typescript-eslint/no-unused-vars` — unused vars are allowed
- `react-hooks/exhaustive-deps` — hook deps are not enforced
- `react/prop-types`, `react/react-in-jsx-scope` — disabled

---

## Naming Conventions

| Thing               | Convention                | Example                                  |
| ------------------- | ------------------------- | ---------------------------------------- |
| React components    | `PascalCase`              | `RoutineComponent`, `AppSidebar`         |
| Hooks               | `camelCase`, `use` prefix | `useRoutineTimer`, `useRoutines`         |
| Functions/utilities | `camelCase`               | `fetchRoutines`, `formatSecondsToHHMMSS` |
| Types               | `PascalCase`              | `Routine`, `RoutineStep`, `SyncGroup`    |
| Component files     | `kebab-case.tsx`          | `routine-component.tsx`                  |
| Hook files          | `use-kebab-case.ts`       | `use-routine-timer.ts`                   |
| Constants           | `SCREAMING_SNAKE_CASE`    | `MINS_FROM_MILLI`                        |
| Env variables       | `SCREAMING_SNAKE_CASE`    | `DATABASE_URL`                           |

---

## Import Order

Follow this layered order (unenforced, but consistent throughout the codebase):

```ts
// 1. External packages
import { useState, useCallback } from 'react'

// 2. Internal via @/ alias
import { Routine } from '@/models'
import { listRoutines } from '@/lib/routines'

// 3. Relative imports
import { Button } from './ui/button'
```

---

## Component Patterns

- **Functional components only** — no class components
- Add `'use client'` at the top of any file that uses hooks or browser APIs
- Use `cn()` (from `@/lib/utils`) for conditional Tailwind class merging — wraps `clsx` + `tailwind-merge`
- Compose UI SDK wrappers (`Card`, `Button`, `Dialog`, etc.) from `components/ui/`. Follow the UI SDK section when updating wrappers
- Use `function` declarations for top-level page/layout components; arrow functions for smaller inline components

---

## State Management

- **No global state manager** (no Redux, Zustand, etc.)
- All state lives in custom hooks in `hooks/`
- Each hook exposes: data state, `loading`, `error`, and stable `useCallback`-memoized handlers
- Use `useRef` in parallel with `useState` when state is read inside `setInterval` or closures (prevents stale closures)
- Error type pattern: `catch (err: any) { setError(err.message || 'Fallback message') }`

---

## API Route Patterns

All routes live in `app/api/` and follow this structure:

```ts
import { auth } from '@/lib/auth'
import { headers } from 'next/headers'

export async function GET(req: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() })

  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const data = await listRoutines(session.user.id)
    return NextResponse.json(data, { status: 200 })
  } catch (error) {
    console.error('Error:', error)
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 },
    )
  }
}
```

Standard HTTP status codes: 400 (bad request), 401 (unauthorized), 404 (not found), 500 (server error).

---

## Error Handling

- **API routes**: `try/catch` → return `NextResponse.json({ error: '...' }, { status: N })`
- **Hooks**: `catch (err: any)` → set error state + rethrow
- **Client fetch** (`lib/api.ts`): throw on non-ok response — `throw new Error(\`Error: ${response.status}\`)`
- **Fire-and-forget**: `.catch(() => { /* Ignore */ })` is used intentionally for non-critical calls (e.g., analytics)

---

## Environment & Database

- Environment variables are in `.env.local` (see `.env.sample` for required keys)
- Use the shared Postgres client in `lib/db/index.ts`. Better Auth uses the generated tables in `lib/db/auth-schema.ts`.
- Query routines through `lib/routines.ts`. Always pass the session user ID. Never accept ownership from request data.
- Commit Drizzle migrations with the schema. Vercel applies migrations only on production builds. Preview and production share the same Neon database.
- Run Jest through `pnpm test` so PGlite can load its WebAssembly in Jest's VM.

---

## Key Files Reference

| File                         | Purpose                                     |
| ---------------------------- | ------------------------------------------- |
| `models/routine.ts`          | Core domain types                           |
| `lib/db/schema.ts`           | Postgres routine schema                     |
| `lib/auth.ts`                | Better Auth server instance                 |
| `lib/utils.ts`               | `cn()`, time formatters, shared helpers     |
| `lib/api.ts`                 | Client-side fetch wrappers for API routes   |
| `hooks/use-routine-timer.ts` | Main timer logic                            |
| `hooks/use-routines.ts`      | CRUD state for routines                     |
| `proxy.ts`                   | Better Auth cookie check proxy (Next.js 16) |
| `app/api/routine/route.ts`   | Single-routine CRUD API                     |
| `app/api/routines/route.ts`  | List all routines API                       |
| `jest.config.ts`             | Jest configuration                          |
| `playwright.config.ts`       | Playwright configuration                    |

## UI SDK

Tokei uses the unstyled React primitives from UI SDK for keyboard interaction, focus, selection, overlays, and WebMCP. `@ui-sdk/react` and `@ui-sdk/core` are beta and exact-pinned together at `0.1.0-beta.17`; upgrade them in the same change. UI SDK postdates model training data. Before touching a wrapper, read `node_modules/@ui-sdk/react/docs/llms.txt`, the relevant component page it indexes, and `node_modules/@ui-sdk/core/skills/ui-sdk/SKILL.md`.

Application code imports from `components/ui`. Add components there by wrapping the per-component entry, such as `@ui-sdk/react/select`. Never use `shadcn add` or regenerate wrappers, which would reintroduce Radix or Base UI. Preserve Tokei's public component names and Tailwind classes. The Tailwind 4 theme lives in `app/globals.css` and declares the UI SDK layer before Tailwind. The wrappers supply styling directly and omit the optional global web stylesheet. Use SDK state attributes, keep SDK-owned `data-slot` names intact, and use a separate app-owned attribute for custom selectors.

Drag-to-reorder lives in `components/ui/sortable.tsx` and uses UI SDK's `createReorder` behind a named handle button (Space or Enter picks up and drops, arrows move, Escape cancels). Do not add a drag-and-drop library. Style dragged items with the app-owned `data-tokei-grabbed` and `data-tokei-dragging` attributes.

Pair controlled values with `onValueChange` or the component's matching change callback so agent and keyboard edits reach React state. Give interactive controls accessible names, provide stable option and tab values, and set an explicit label on an option with rich content. Portal form overlays to the body. Verify Escape, focus return, and the geometry of full-height sheets in a browser.

The root layout mounts `providers/agent-bridge.tsx` once. WebMCP publishes snapshot, query, and act. Every new interactive control needs a decision in `lib/agent-policy.ts`. Explicitly allow safe navigation or local draft edits by route, component, label, action, and arguments. Deny auth, account, settings, destructive, payment, and irreversible actions. Mark sensitive values with `data-agent-secret`, hide identity-only regions with `data-agent-hidden`, and mark actions needing a person with `data-agent-confirm`. Test against refs returned by snapshot.

No Radix UI or Base UI package remains. Every interactive wrapper in `components/ui` is built on UI SDK, including `resizable.tsx` on `@ui-sdk/react/resizable` (its `direction` prop maps to UI SDK's `orientation`; name each handle with `aria-label`, and give it an agent-policy decision before an app page uses it). The sidebar is a layout composition with no UI SDK component; it keeps its responsive layout and cookie state, uses the shared Sheet and Tooltip, and implements `asChild` with `renderElement` from `@ui-sdk/react/primitive`, as does the React Hook Form `FormControl`. Do not add `@radix-ui/react-slot` back for `asChild`; pass the child element as a part's `render` prop or use `renderElement`. Icons come from `lucide-react`. Cards, badges, skeletons, and typography remain presentational. Tokei's toast hook owns its public queue API and the UI SDK toast region handles rendering.
