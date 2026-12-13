# Tokei 時計

Tokei (時計, meaning 'clock' in Japanese) is a free, open-source timer app built for power users. Designed specifically for chefs in the kitchen, it helps manage multiple timers simultaneously, ensuring all dishes are finished at the perfect moment.

Built with:

- Next.js
- TypeScript
- Tailwind CSS
- Vercel Web Analytics and Speed Insights
- Postgres with Drizzle ORM and postgres.js
- Better Auth
- UI SDK (`@ui-sdk/react` and `@ui-sdk/core`) components with shadcn/ui styling

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for how to contribute and the PR requirements (`pnpm run ci`).

## Local setup

1. Create an empty local Postgres database and copy `.env.sample` to `.env.local`.
2. Set `DATABASE_URL` to the local database. Generate `BETTER_AUTH_SECRET` with `openssl rand -base64 32`. Set the Google client ID and secret for Google sign-in. Register `http://localhost:3000/api/auth/callback/google` as the local callback.
3. Run `pnpm db:migrate` and `pnpm dev`. Visit http://localhost:3000.

## Database changes

Edit the routine schema in `lib/db/schema.ts`. If the auth configuration changes, regenerate `lib/db/auth-schema.ts` with the CLI matching the installed Better Auth version. Run `pnpm db:generate`, review the SQL, and commit the migration and metadata together. The route tests run the migrations against an in-memory Postgres instance with PGlite.

Vercel uses Neon for production and previews. The application uses the pooled `DATABASE_URL`. Production builds apply migrations with `DATABASE_URL_UNPOOLED` when available. Previews share production data and skip migrations, so schema changes must remain compatible with the running version.

## Package manager

Use pnpm 11.24.0, pinned in `package.json`. Install it with
`npm install --global pnpm@11.24.0` if pnpm is not available.
Run `pnpm install --frozen-lockfile` after cloning. Commit `pnpm-lock.yaml`
when dependencies change; do not generate npm or Yarn lockfiles.

## Node.js runtime

Use Node.js 24 for local development, validation, and deployment.
The runtime is declared in `package.json` and `.nvmrc`.
