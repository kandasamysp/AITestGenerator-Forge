Table of Contents
- [Overview](#-overview)
- [Key Differentiators](#key-differentiators)
- [Architecture](#-architecture)
- [Features](#-features)
- [Tech Stack](#-tech-stack)
- [Project Structure](#-project-structure)
- [Getting Started](#-getting-started)
- [Development](#-development)
- [Deployment](#-deployment)
- [API Reference](#-api-reference)
- [Testing](#-testing)
- [Contributing](#-contributing)
- [License](#-license)

---

##  Overview

A next-generation test management application built on Atlassian Forge, designed to compete with Zephyr Scale. This solution leverages AI to revolutionize test case authoring, automate script generation, and provide comprehensive test cycle management—all natively integrated within Jira.

## Key Differentiators

-  **AI-Powered Test Generation**: Automatically create test cases from user stories, API contracts, or natural language
-  **Automated Script Creation**: Generate executable automation scripts (Python, JavaScript) from test steps
-  **Script Library**: Store, tag, and reuse automation scripts across multiple test cases
-  **Native Jira Experience**: Seamless integration with Jira's UI using Forge UI Kit
-  **Full Test Management**: Complete test cycle, plan, and execution management
-  **Scalable Microservices**: Independent, scalable services for AI, execution, and integrations

---

## 🏗️ Architecture

### High-Level Architecture

The app is built entirely as a single Forge deployable, no self-hosted microservices or infrastructure to run. This keeps the "native Jira experience" claim honest, keeps operating cost near zero, and avoids the extra Marketplace security review that comes with routing customer data through externally-hosted services.

![High-Level Architecture Diagram](docs/high-level-architecture.png)

**Key Components:**
- **Forge UI Kit**: project page frontend, rendered natively inside Jira
- **Forge Functions**: resolvers for test case/cycle CRUD, AI generation, and CI result ingestion (via a `webtrigger`)
- **Forge SQL**: structured data — test cases, cycles, executions
- **Forge Custom Entities / KVS**: scripts, config, cache
- **External calls made directly from Forge functions via declared egress** (no middle-tier to host or scale): LLM provider for AI generation, CI/CD systems (Jenkins, GitHub Actions) for pushing automation results, and Zephyr Scale/Xray APIs for one-time migration import

There is intentionally no "AI Service", "Jira Integration", or "Script Library" microservice — Forge functions already have first-class access to Jira's REST API (`asUser`/`asApp`) and can call an LLM API directly, so a separate hosted service would only add latency, cost, and deployment surface without buying anything.

### Database Schema

Tenant isolation is handled by the Forge platform (each app installation gets its own Forge SQL database), so the schema itself only models the product domain.

![Database Schema Diagram](docs/db-schema.png)

**Core Entities:**
- **TEST_CASE**: Test specifications; supports `CLASSIC` and `BDD` templates, links to a Jira requirement via `requirement_issue_key`, and tracks `source_system`/`source_id` for cases migrated from Zephyr/Xray/CSV
- **TEST_STEP**: Individual test actions; `keyword` (GIVEN/WHEN/THEN/AND) is set for BDD steps, null for classic steps
- **TEST_CYCLE**: Test execution cycles and planning
- **TEST_EXECUTION**: Execution results and tracking, including whether a result came from a manual run or CI (`triggered_by`, `ci_run_id`)
- **SCRIPT**: Reusable automation scripts, tagged by language and automation framework (Selenium, Cucumber, TestNG, JUnit, Playwright, Cypress, Katalon, Robot Framework)
- **SCRIPT_USAGE**: Links scripts to the test cases that use them
- **REPORT_SCHEDULE**: Scheduled report generation (PDF/Excel), driven by a Forge `scheduledTrigger`

## Features

### 1. Test Case Management
- [ ] Create, read, update, delete test cases
- [ ] Support for rich test steps with expected results
- [ ] Version control and change history
- [ ] Folder organization and tagging
- [ ] Bulk operations and imports

### 2. Test Cycle & Plan Management
- [ ] Create test plans with objectives
- [ ] Group test cases into cycles
- [ ] Assign test cases with priorities
- [ ] Track execution status and progress
- [ ] Generate execution reports

### 3. Test Execution
- [ ] Execute tests manually or automatically
- [ ] Record results (Pass/Fail/Blocked)
- [ ] Execution history tracking
- [ ] Integration with test runners

### 4. AI Test Authoring
- [ ] Generate tests from user stories
- [ ] API contract to test case generation
- [ ] Natural language to test steps
- [ ] Test data generation
- [ ] Coverage analysis and gap detection

### 5. Script Library
- [ ] Store automation scripts
- [ ] Multiple language support
- [ ] Version control for scripts
- [ ] Tag and search capabilities
- [ ] Script reuse across test cases

---
## 🛠️ Tech Stack

### Forge App (the whole product)

| Component | Technology | Purpose |
|-----------|-----------|---------|
| Framework | Atlassian Forge | Native Jira integration, single deployable |
| Backend | Node.js (Forge Functions) | Resolvers, webtrigger, scheduledTrigger |
| Frontend | Forge UI Kit | Native Jira UI components |
| Database | Forge SQL | Test cases, cycles, executions |
| Storage | Forge Custom Entities / KVS | Scripts, config, cache |
| AI | Direct LLM API call (egress) | Test/script generation, no hosted AI service |

There is no separate microservices layer, Docker, Kubernetes, Redis, Nginx, or Prometheus/Grafana stack to build or operate. Everything ships and scales as part of the Forge app. If test execution orchestration ever needs to run longer than Forge's function timeout allows, the only external piece to consider is a thin CI relay (e.g. a Jenkins webhook target) — not a hosted service with its own database.

---

## 📁 Project Structure

```
AITestGenerator/
├── AITestGenerator-forge/              # Forge App workspace
│   ├── src/
│   │   ├── index.js                   # Main app entry
│   │   ├── frontend/
│   │   │   └── index.jsx              # Forge UI components
│   │   └── resolvers/
│   │       └── index.js               # GraphQL resolvers
│   ├── AGENTS.md                      # Agent configurations
│   ├── manifest.yml                   # Forge manifest (scopes, egress permissions)
│   ├── package.json                   # Dependencies
│   └── .eslintrc                      # Linting rules
├── docs/                              # Documentation & diagrams
│   ├── high-level-architecture.puml   # Architecture diagram
│   ├── db-schema.puml                 # Database schema
│   └── roadmap.md                     # Feature roadmap vs. competitors
└── README.md                          # This file
```

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- Forge CLI
- An API key for the chosen LLM provider (for AI test generation)

### Installation

1. **Clone the repository:**
   ```bash
   git clone <repository-url>
   cd AITestGenerator
   ```

2. **Install Forge dependencies:**
   ```bash
   cd AITestGenerator-forge
   npm install
   ```

3. **Configure Forge CLI:**
   ```bash
   forge register
   forge login
   ```

4. **Deploy to Jira:**
   ```bash
   forge deploy
   ```

---

##  Development

### Local Development

```bash
# Start forge development mode
cd AITestGenerator-forge
forge tunnel

# In another terminal, develop with hot reload
npm run dev
```

### Code Quality

```bash
npm run lint
npm run format
```

---

### Forge Deployment

```bash
forge deploy --no-account
```
---

## 📊 Architecture Diagrams

See the complete architecture and database schema diagrams:
- **[High-Level Architecture](docs/high-level-architecture.png)** - System components and data flow
- **[Database Schema](docs/db-schema.png)** - Entity relationships

Source files: [high-level-architecture.puml](docs/high-level-architecture.puml) | [db-schema.puml](docs/db-schema.puml)

See **[docs/roadmap.md](docs/roadmap.md)** for the phased feature plan to reach parity with, and differentiate from, competitors like AIO Tests, Zephyr Scale, and Xray.



