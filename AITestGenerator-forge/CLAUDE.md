# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Forge-specific operating rules (CLI usage, deployment, scopes, tunnelling, module constraints) live in
[AGENTS.md](AGENTS.md) in this same directory — read that first for *how* to run Forge commands. This file
covers what's specific to this app's architecture and code.

## Commands

Run from this directory (`AITestGenerator-forge/`):

```bash
npm install                 # install dependencies
npm run lint                # eslint src/**/*
forge lint                  # validate manifest.yml + app code (run after any manifest change)
forge lint --fix            # auto-fix manifest lint warnings (e.g. deprecated egress format)
forge tunnel                # local dev with hot reload against a real Jira site
forge deploy --environment development         # build & deploy (non-interactive: add --non-interactive)
forge install --upgrade --non-interactive --site <site> --product jira --environment development
forge install list --non-interactive            # see current installs + whether they're up to date
forge logs -e development --since 15m           # tail resolver logs for debugging
```

There is no test suite and no separate build step — `forge deploy` handles bundling. Whenever `manifest.yml`
scopes or `permissions.external.fetch` egress entries change, you must redeploy **and then**
`forge install --upgrade` any existing install for the change to take effect (the CLI will warn about this
after `forge deploy`).

## Architecture

This is a single Forge app (UI Kit, native rendering — no Custom UI, no iframe) with **no separate backend
services**. That's a deliberate choice, not an oversight: see `../docs/high-level-architecture.puml` and
`../docs/roadmap.md` for the reasoning (the app competes with a "Jira-native, no tool switching" competitor,
so routing data through self-hosted microservices would undercut the app's own positioning and add
Marketplace review friction). Everything runs as:

- **Frontend** (`src/frontend/index.jsx`): a single `App` component rendered via `ForgeReconciler`, backed by
  `@forge/react` UI Kit components and `invoke()` from `@forge/bridge` to call resolvers.
- **Backend** (`src/resolvers/index.js`, exported via `src/index.js`): one `@forge/resolver` `Resolver`
  instance with all functions defined in this single file (`listTestCases`, `getTestCase`, `createTestCase`,
  `updateTestCase`, `deleteTestCase`). Data is scoped per Jira project using
  `req.context.extension.project.key`, available because the app registers a `jira:projectPage` module.
- **Storage**: Forge SQL (`@forge/sql`, mysql engine, declared in `manifest.yml` under `modules.sql`). Tables
  are `test_case` and `test_step`; see `../docs/db-schema.puml` for the full intended schema (later phases add
  `test_cycle`, `test_execution`, `script`, `script_usage`, `report_schedule`).
- **AI / external calls**: made directly from a Forge function via declared egress
  (`permissions.external.fetch.backend` in `manifest.yml`) — there is no separate AI microservice. The
  `api.openai.com` entry is a placeholder; update it once an actual LLM provider is chosen.

There is intentionally no `TENANT` table or `tenant_id` column anywhere in the schema — Forge provisions an
isolated Forge SQL database per app installation (per Jira site), so tenant isolation is handled by the
platform, not modeled in application code.

### Forge SQL migration pattern

Schema changes go through `migrationRunner` in `src/resolvers/index.js`, enqueued and run once per cold start
via a memoized `ensureSchema()` promise:

```js
let schemaReady;
const ensureSchema = () => {
  if (!schemaReady) {
    schemaReady = migrationRunner
      .enqueue('vNNN_description', `CREATE TABLE IF NOT EXISTS ... ;`)
      .run();
  }
  return schemaReady;
};
```

Migrations are idempotent and tracked by name (`migrationRunner` records which have already run), so
re-running `ensureSchema()` on every cold start is safe. Every resolver that touches SQL calls
`await ensureSchema()` first. When adding a table or column, append a new `.enqueue('vNNN_...', ...)` call —
never edit a previously-shipped migration's SQL, since it won't re-run against installs that already applied
it.

### UI Kit component gotchas

This app uses UI Kit (native rendering), not Custom UI — per `AGENTS.md`, only components exported by
`@forge/react` are allowed; no raw HTML elements (`<div>`, `<strong>`, etc.) and no third-party React
component libraries. Two things that aren't obvious from the component names and will silently fail to
render a label if missed:

- **`Textfield`, `TextArea`, and `Select` do not accept a `label` prop.** Their actual prop types (checked
  against `node_modules/@atlaskit/forge-react-types`) don't include `label`. Pair each field with a separate
  `Label` component instead, connected via a matching `id` and `labelFor` (or `inputId` for `Select`):

  ```jsx
  <Label labelFor="tc-name">Name</Label>
  <Textfield id="tc-name" value={...} onChange={...} />
  ```

- **`Select`'s `value`/`onChange` use option objects** (`{ label, value }`), not raw values — mirrors
  `@atlaskit/select` conventions, not a plain HTML `<select>`.

When adding a new UI Kit component to `src/frontend/index.jsx`, verify its actual prop shape under
`node_modules/@atlaskit/forge-react-types/dist/types/components/__generated__/<Component>Props.codegen.d.ts`
before assuming standard HTML/React prop conventions apply — several UI Kit components diverge from what
their names suggest.
