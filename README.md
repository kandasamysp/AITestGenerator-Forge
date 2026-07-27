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

The system is built with a modular architecture separating the Forge frontend, backend services, and microservices layer.

![High-Level Architecture Diagram](docs/high-level-architecture.png)

**Key Components:**
- **Jira Cloud Environment**: Forge UI Kit for frontend, Forge Backend for API, Forge SQL/Object Store for data
- **Microservices Layer**: AI Service, Jira Integration, Test Execution, Script Library
- **External Systems**: LLM providers, Jira Cloud/Data Center, Zephyr Scale integration

### Multi-Tenant Database Design

The database is structured to support multi-tenant scenarios with proper data isolation.

![Database Schema Diagram](docs/tenant-based-db-management.png)

**Core Entities:**
- **TENANT**: Organization/workspace isolation
- **TEST_CASE**: Test specifications and steps
- **TEST_CYCLE**: Test execution cycles and planning
- **SCRIPT**: Reusable automation scripts
- **TEST_STEP**: Individual test actions
- **TEST_EXECUTION**: Execution results and tracking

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

### Forge App

| Component | Technology | Purpose |
|-----------|-----------|---------|
| Framework | Atlassian Forge | Native Jira integration |
| Backend | Node.js + TypeScript | Serverless functions |
| Frontend | Forge UI Kit | Native Jira UI components |
| Database | Forge SQL + Object Store | Secure data storage |

### Microservices

| Service | Technology | Purpose | Key Spring Ecosystem Components |
|---------|-----------|---------|--------------------------------|
| AI Service | Java 21 + Spring Boot | LLM integration and test generation | Spring AI, Spring WebFlux, Spring Boot Starter OpenAI |
| Jira Integration | Java 21 + Spring Boot | Jira/Zephyr API integration | Spring Web, Spring WebClient, Camel Jira Starter |
| Test Execution | Java 21 + Spring Boot | Test execution orchestration | Spring Scheduling, Spring Data JPA, Spring Cloud Stream |
| Script Library | Java 21 + Spring Boot | Script management and storage | Spring Data JPA, Spring Cache (Redis), Spring Validation |

### Infrastructure

| Component | Technology | Purpose |
|-----------|-----------|---------|
| Containerization | Docker | Service containerization |
| Orchestration | Kubernetes | Production deployment |
| Message Queue | Redis | Job queuing for test execution |
| API Gateway | Nginx | Service routing and load balancing |
| Monitoring | Prometheus + Grafana | Metrics and monitoring |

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
│   ├── manifest.yml                   # Forge manifest
│   ├── package.json                   # Dependencies
│   └── .eslintrc                      # Linting rules
├── docs/                              # Documentation & diagrams
│   ├── high-level-architecture.puml   # Architecture diagram
│   └── tenant-based-db-management.puml # Database schema
└── README.md                          # This file
```

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ or Java 21+
- Forge CLI
- Docker (for microservices)
- Kubernetes cluster (for production)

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
- **[Database Schema](docs/tenant-based-db-management.png)** - Entity relationships and multi-tenant design

Source files: [high-level-architecture.puml](docs/high-level-architecture.puml) | [tenant-based-db-management.puml](docs/tenant-based-db-management.puml)



