# Feature Roadmap

Context: primary competitor is [AIO Tests](https://www.aiotests.com/), a Jira-native test
management app. Their pitch is "everything in Jira, no tool switching," backed by AI test
generation, BDD support, CI/CD framework integrations, traceability/reporting, and migration
tooling from Zephyr/Xray. This roadmap sequences work to reach parity and then differentiate,
while staying inside the Forge-native architecture (see [high-level-architecture.puml](high-level-architecture.puml)
and [db-schema.puml](db-schema.puml)) rather than the microservices approach in the original plan.

## Phase 1 — Core test management (MVP)

Table-stakes; nothing here is a differentiator, but the app is unusable without it.

- Test case CRUD, `CLASSIC` and `BDD` templates (`TEST_CASE.template_type`)
- Test steps with Gherkin keywords for BDD (`TEST_STEP.keyword`)
- Folder/tag organization, bulk operations
- Test plans/cycles (`TEST_CYCLE`) and manual execution recording (`TEST_EXECUTION`)
- Forge SQL schema from `db-schema.puml`, scoped implicitly per installation (no tenant modeling needed)

## Phase 2 — AI test authoring (primary differentiator)

This is the wedge — AIO Tests has AI generation too, so it must be as good or better, not just present.

- Generate test cases directly from a Jira issue/user story via a Forge function calling the LLM
  provider through declared egress (`manifest.yml` → `permissions.external.fetch.backend`)
- Customizable generation prompts: positive / negative / edge-case / end-to-end scenarios
- API-contract-to-test-case generation
- Coverage gap detection (flag requirements/issues with no linked test case, via `requirement_issue_key`)

## Phase 3 — Automation & CI integration

Without this, teams can't retire their existing automation pipeline to adopt the app.

- `webtrigger` endpoint to ingest automation results (`TEST_EXECUTION.triggered_by = CI`, `ci_run_id`)
- Framework tagging and reporting support: Selenium, Cucumber, TestNG, JUnit, Playwright, Cypress,
  Katalon, Robot Framework (`SCRIPT.framework`)
- Jenkins / generic CI pipeline documentation for pushing results to the webtrigger
- AI-assisted automation script generation from test steps (Python/JS), stored via `SCRIPT`/`SCRIPT_USAGE`

## Phase 4 — Reporting & traceability

- Traceability view: `TEST_CASE.requirement_issue_key` → Jira issue, rolled up per project/cycle
- Execution burndown and coverage metrics per `TEST_CYCLE`
- Scheduled report generation (`REPORT_SCHEDULE`, driven by a Forge `scheduledTrigger`), PDF/Excel export

## Phase 5 — Migration tooling

Needed to convert teams currently on a competitor, not just greenfield adopters.

- Import from Zephyr Scale and Xray via their REST APIs, populating `TEST_CASE.source_system` /
  `source_id` for dedup and audit
- CSV/Excel bulk import
- Gherkin/BDD file import

## Explicitly out of scope for now

- Any self-hosted service (Java/Spring Boot microservices, Docker, Kubernetes, Redis, Nginx,
  Prometheus/Grafana) — see [high-level-architecture.puml](high-level-architecture.puml) for why
  this isn't needed on Forge.
- A `TENANT` entity or manual tenant isolation — Forge provisions isolated storage per app
  installation already.
