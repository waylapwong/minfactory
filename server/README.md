# Backend

## Runtime

- Use Node.js 24.15 or newer within the 24.x line.
- The application and compiled output use native ECMAScript modules (ESM). Backend tests run with Vitest and use SWC to emit test modules with NestJS decorator metadata.

## TypeScript

TypeScript 6 requires an explicit `rootDir`. The backend uses `.` to preserve the existing `dist/src` output layout.

Use `.js` extensions in relative TypeScript imports. NodeNext resolves these to the corresponding TypeScript sources during compilation and preserves valid Node.js ESM imports in the output.

Use TypeORM's `Relation<T>` wrapper for entity relation properties to prevent circular ESM imports from being evaluated by decorator metadata.

Use the modular `firebase-admin/app` and `firebase-admin/auth` entry points instead of the CommonJS namespace export.

## Migrations

Database schema changes are managed through TypeORM migrations. The application does not run migrations or synchronize the schema when the backend starts. `DB_SYNCHRONIZE` is not used.

For local development, create or generate migrations and run them explicitly:

```bash
npm --prefix server run migration:create -- src/core/migrations/Name
npm --prefix server run migration:generate -- src/core/migrations/Name
npm --prefix server run migration:show
npm --prefix server run migration:run
npm --prefix server run migration:revert
```

The non-production migration scripts use TypeORM's ESM-aware TypeScript CLI and load `server/.env` automatically, so there is no need to source it in each terminal. The `:dist` scripts use the compiled ESM files and expect database variables to be provided by the deployment environment.

There is exactly one initial migration per feature: minFactory users, minRPS games, minPoker games, and the complete minAdvent schema. The minAdvent migration creates its three tables with the current entity column lengths. Migration timestamps order the user table before minPoker and minAdvent, which reference it.

For a new database, create an empty database and its application user first, then configure the environment variables to point to that database. Before deploying this change, update the Heroku config vars as well: the CD release phase runs migrations against its currently configured database. Check the target database name before running migrations. Run `migration:show` and `migration:run` explicitly; verify the tables and migration history before importing data. Import referenced user records before dependent minPoker and minAdvent records. Keep the old database unchanged until the export and import have both been verified. This initial migration set is intended for an empty database and must not be run against the old database or any database containing the former MinAdvent migration history.

Heroku runs the compiled migration command in its release phase after the server build. The release fails if a migration fails. To inspect or run the compiled migration set manually, use `migration:show:dist` or `migration:run:dist` after building the server.
