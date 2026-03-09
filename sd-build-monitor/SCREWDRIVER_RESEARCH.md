# Screwdriver.cd -- Comprehensive Research Document

## Table of Contents

1. [API Structure](#1-api-structure)
2. [UI Features and Limitations](#2-ui-features-and-limitations)
3. [Pipeline Configuration (screwdriver.yaml)](#3-pipeline-configuration)
4. [Authentication and Authorization](#4-authentication-and-authorization)
5. [Key Concepts](#5-key-concepts)
6. [Real-Time Features](#6-real-time-features)

---

## 1. API Structure

The Screwdriver API is a Hapi.js-based RESTful API. All endpoints are prefixed with `/v4`.
Interactive Swagger documentation is available at `/v4/documentation` and the OpenAPI spec at `/v4/openapi.json`.

**Constraints:** Maximum payload size of 1 MB per request (Hapi framework limitation).

The API comes preloaded with 18 resource plugins: auth, banners, builds, buildClusters, collections, commands, coverage (optional), events, jobs, pipelines, secrets, stages, stageBuilds, templates, tokens, webhooks, stats, and isAdmin.

### 1.1 Authentication Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/v4/auth/login/{scmContext}` | OAuth login (redirects to SCM provider) |
| POST | `/v4/auth/login/{scmContext}` | OAuth login (POST variant) |
| GET | `/v4/auth/login/key?token={API_TOKEN}` | Token-based login |
| GET | `/v4/auth/login/guest` | Guest login |
| GET | `/v4/auth/token` | Get JWT (after OAuth) |
| GET | `/v4/auth/token?api_token={TOKEN}` | Exchange API token for JWT |
| GET | `/v4/auth/key` | Get public key for JWT verification |
| POST | `/v4/auth/logout` | Logout |
| GET | `/v4/auth/contexts` | List all SCM contexts |
| GET | `/v4/auth/crumb` | Generate CSRF crumb |

### 1.2 Pipeline Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/v4/pipelines` | List pipelines (supports `page`, `count`, `sort`, `sortBy`, `search`, `configPipelineId`, `ids[]`) |
| POST | `/v4/pipelines` | Create pipeline (`checkoutUrl`, optional `rootDir`) |
| GET | `/v4/pipelines/{id}` | Get single pipeline |
| PUT | `/v4/pipelines/{id}` | Update pipeline |
| DELETE | `/v4/pipelines/{id}` | Delete pipeline |
| POST | `/v4/pipelines/{id}/sync` | Sync pipeline (re-reads screwdriver.yaml, updates jobs/workflow) |
| POST | `/v4/pipelines/{id}/sync/webhooks` | Sync webhooks |
| POST | `/v4/pipelines/{id}/sync/pullrequests` | Sync pull request jobs |
| GET | `/v4/pipelines/{id}/events` | List pipeline events (supports `page`, `count`, `sort`, `type`, `prNum`, `groupEventId`, `sha`, `author`, `creator`, `message`, `id` with `gt:`/`lt:` prefix) |
| GET | `/v4/pipelines/{id}/builds` | List pipeline builds (supports `page`, `count`, `sort`, `latest`, `groupEventId`, `sortBy`, `fetchSteps`, `readOnly`) |
| GET | `/v4/pipelines/{id}/jobs` | List pipeline jobs (supports `archived`, `type=[pr|pipeline]`, `jobName`) |
| GET | `/v4/pipelines/{id}/jobs/{jobName}/latestBuild` | Get latest build for a job (supports `?status=SUCCESS`) |
| GET | `/v4/pipelines/{id}/secrets` | List pipeline secrets |
| GET | `/v4/pipelines/{id}/triggers` | List pipeline triggers |
| GET | `/v4/pipelines/{id}/stages` | List pipeline stages (supports `page`, `count`, `sort`, `sortBy`, `name`) |
| GET | `/v4/pipelines/{id}/admin` | Get pipeline admin |
| GET | `/v4/pipelines/{id}/metrics` | Get event metrics (supports `startTime`, `aggregateInterval`, `downtimeJobs[]`, `downtimeStatuses[]`) |
| GET | `/v4/pipelines/{id}/tokens` | List pipeline tokens |
| POST | `/v4/pipelines/{id}/token` | Create pipeline token |
| PUT | `/v4/pipelines/{pipelineId}/tokens/{tokenId}` | Update pipeline token |
| PUT | `/v4/pipelines/{pipelineId}/tokens/{tokenId}/refresh` | Refresh pipeline token |
| DELETE | `/v4/pipelines/{pipelineId}/tokens/{tokenId}` | Delete pipeline token |
| DELETE | `/v4/pipelines/{pipelineId}/tokens` | Delete all pipeline tokens |
| DELETE | `/v4/pipelines/{id}/caches?scope={scope}&cacheId={id}` | Delete cache (scope: `pipelines|jobs|events`) |
| POST | `/v4/pipelines/{id}/startall` | Start all child pipelines |
| POST | `/v4/pipelines/{id}/openPr` | Open a pull request |

### 1.3 Build Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/v4/builds/{id}` | Get single build |
| PUT | `/v4/builds/{id}` | Update build (e.g., set status) |
| GET | `/v4/builds/{id}/steps` | List build steps (supports `?status=active|failure|success`) |
| GET | `/v4/builds/{id}/steps/{name}` | Get a specific build step |
| PUT | `/v4/builds/{id}/steps/{name}` | Update a build step (code, startTime, endTime, lines) |
| GET | `/v4/builds/{id}/steps/{name}/logs` | **Stream/get build logs** (supports `from`, `pages`, `sort`) |
| GET | `/v4/builds/{id}/artifacts` | Get all build artifacts as ZIP |
| GET | `/v4/builds/{id}/artifacts/{name*}` | Get specific artifact (supports `?type=download|preview`, `?dir=true`) |
| GET | `/v4/builds/{id}/metrics` | Get step metrics for a build (supports `startTime`, `endTime`) |
| GET | `/v4/builds/statuses` | Bulk get build statuses (supports `jobIds`, `numBuilds`, `offset`) |

### 1.4 Event Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/v4/events/{id}` | Get single event |
| GET | `/v4/events/{id}/builds` | List builds for an event (supports `fetchSteps`, `readOnly`) |
| GET | `/v4/events/{id}/metrics` | Get build metrics for an event (supports `startTime`, `endTime`) |
| PUT | `/v4/events/{id}/stop` | Stop all builds for an event |

### 1.5 Job Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/v4/jobs/{id}` | Get single job |
| PUT | `/v4/jobs/{id}` | Update job (state: `ENABLED` or `DISABLED`) |
| GET | `/v4/jobs/{id}/builds` | List job builds (supports `page`, `count`, `sort`, `sortBy`, `fetchSteps`, `readOnly`) |
| GET | `/v4/jobs/{id}/latestBuild` | Get latest build (supports `?status=SUCCESS`) |
| GET | `/v4/jobs/{id}/metrics/builds` | Get build metrics (supports `startTime`, `endTime`) |
| GET | `/v4/jobs/{id}/metrics/steps/{stepName}` | Get step metrics for a job |

### 1.6 Secret Endpoints

| Method | Path | Description | Permission |
|--------|------|-------------|------------|
| GET | `/v4/secrets/{id}` | Get a secret | Write |
| POST | `/v4/secrets` | Create a secret (`pipelineId`, `name`, `value`, `allowInPR`) | Admin |
| PUT | `/v4/secrets/{id}` | Update a secret (`value`, `allowInPR`) | Admin |
| DELETE | `/v4/secrets/{id}` | Delete a secret | Admin |
| GET | `/v4/pipelines/{id}/secrets` | List pipeline secrets | Write |

### 1.7 Template Endpoints (Job Templates)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/v4/templates` | List templates (supports `namespace`, `search`, `distinct`, `sort`, `sortBy`, `page`, `count`, `getCount`) |
| GET | `/v4/templates/{name}/{tag_or_version}` | Get template by name+tag or name+version |
| GET | `/v4/templates/{id}` | Get template by ID |
| POST | `/v4/templates` | Create/publish template (build scope only) |
| DELETE | `/v4/templates/{name}` | Delete template and all versions/tags |
| DELETE | `/v4/templates/{name}/versions/{version}` | Delete specific version |
| GET | `/v4/templates/{name}/{version}/usage/pipelines` | Get pipelines using this template version |
| PUT | `/v4/templates/{templateName}/tags/{tagName}` | Create/update template tag |
| DELETE | `/v4/templates/{templateName}/tags/{tagName}` | Delete template tag |

### 1.8 Pipeline Template Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/v4/pipeline/templates` | List pipeline templates (supports `sort`, `sortBy`, `page`, `count`) |
| GET | `/v4/pipeline/templates/{namespace}/{name}/versions` | List versions for a pipeline template |
| POST | `/v4/pipeline/template` | Create pipeline template |
| POST | `/v4/pipeline/template/validate` | Validate a pipeline template |

### 1.9 Command Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/v4/commands` | List commands (supports `namespace`, `search`, `distinct`, `sort`, `sortBy`, `page`, `count`, `getCount`) |
| GET | `/v4/commands/{namespace}/{name}` | Get all versions of a command |
| GET | `/v4/commands/{namespace}/{name}/{tag_or_version}` | Get specific command version or tag |
| POST | `/v4/commands` | Create/publish command (build scope only) |
| DELETE | `/v4/commands/{namespace}/{name}` | Delete command and all versions/tags |
| DELETE | `/v4/commands/{namespace}/{name}/versions/{version}` | Delete specific version |
| PUT | `/v4/commands/{namespace}/{name}/tags/{tagName}` | Create/update command tag |
| DELETE | `/v4/commands/{namespace}/{name}/tags/{tagName}` | Delete command tag |

### 1.10 Token Endpoints (User Tokens)

| Method | Path | Description |
|--------|------|-------------|
| GET | `/v4/tokens` | List user tokens |
| POST | `/v4/tokens` | Create user token (`name`, optional `description`) |
| PUT | `/v4/tokens/{id}` | Update token |
| PUT | `/v4/tokens/{id}/refresh` | Refresh token value |
| DELETE | `/v4/tokens/{id}` | Delete token |

### 1.11 Collection Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/v4/collections` | List user collections |
| POST | `/v4/collections` | Create collection (`name`, optional `description`, `pipelineIds`) |
| GET | `/v4/collections/{id}` | Get single collection |
| PUT | `/v4/collections/{id}` | Update collection |
| DELETE | `/v4/collections/{id}` | Delete collection |
| PUT | `/v4/collections/{id}/pipelines?ids[]={pipelineId}` | Add pipelines to collection |
| DELETE | `/v4/collections/{id}/pipelines?ids[]={pipelineId}` | Remove pipelines from collection |

### 1.12 Stage Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/v4/stages/{id}` | Get single stage |
| GET | `/v4/stages/{id}/stageBuilds` | List stage builds (supports `?eventId={eventId}`) |

### 1.13 Other Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/v4/banners` | List banners |
| POST | `/v4/banners` | Create banner |
| GET/PUT/DELETE | `/v4/banners/{id}` | CRUD on single banner |
| GET | `/v4/buildclusters` | List build clusters |
| POST | `/v4/buildclusters` | Create build cluster |
| GET/PUT/DELETE | `/v4/buildclusters/{name}` | CRUD on single build cluster |
| GET | `/v4/isAdmin` | Check if current user is admin |
| GET | `/v4/status` | API status check |
| GET | `/v4/stats` | System statistics |
| GET | `/v4/metrics` | Application metrics |
| GET | `/v4/versions` | Package versions and dependencies |
| GET | `/v4/release` | Release information |
| GET | `/v4/coverage/info` | Coverage metadata |
| GET | `/v4/coverage/token` | Coverage server token |
| GET | `/pipelines/{pipelineId}/badge` | Pipeline status badge (no /v4 prefix) |
| GET | `/pipelines/{pipelineId}/{jobName}/badge` | Job status badge (no /v4 prefix) |

---

## 2. UI Features and Limitations

### 2.1 Technology Stack

- **Framework:** Ember.js (kept on latest LTS)
- **Repository:** github.com/screwdriver-cd/ui
- **Configuration:** Supports environment-based config for API URL, store URL, avatars, custom documentation links

### 2.2 Features Provided

- **Pipeline Dashboard:** Visual workflow graph showing job dependencies and execution flow
- **Build Log Viewer:** Step-by-step log viewing for in-progress and completed builds; logs loaded in paginated chunks (100 lines per "page")
- **Workflow Graph Visualization:** Interactive DAG showing job relationships, with special icons for virtual jobs
- **Artifact Browsing:** Download individual artifacts or entire artifact directories as ZIP (max 2 GB)
- **Secret Management:** Create, update, delete secrets with allowInPR toggle
- **Token Management:** Create/manage user and pipeline access tokens
- **Template/Command Browser:** Browse and search available templates and commands at `<UI_URL>/templates` and `<UI_URL>/commands`
- **Collections:** Group pipelines into user-defined collections for organization
- **Build Status Badges:** Embeddable SVG badges for pipeline/job status
- **Jobs List View:** Table view with stages column, sortable by stage, configurable number of historical builds shown
- **PR View:** Separate view for pull request events and builds
- **Parameters:** Support for parameterized builds with UI input
- **Stages:** Visual grouping of jobs into stages

### 2.3 Known Limitations

- **No native real-time push:** The UI polls the API for build status updates rather than receiving server-pushed events (see Section 6)
- **Log retrieval is polling-based:** For in-progress builds, the UI fetches log chunks from the API, which reads from S3; there is no true streaming protocol
- **1 MB API payload limit:** Large configurations or responses may hit the Hapi framework constraint
- **Artifact ZIP limit:** Maximum 2 GB for directory downloads
- **Single search field:** For event queries, only one search field (sha, author, creator, or message) can be used at a time
- **Ember.js monolith:** The entire UI is a single Ember application, which can be challenging to extend or customize incrementally

---

## 3. Pipeline Configuration

### 3.1 screwdriver.yaml Structure

The `screwdriver.yaml` file lives at the root of the repository (or in a configured `rootDir`). Top-level keys:

```yaml
shared:          # Shared configuration applied to all jobs
  image: node:lts
  environment:
    FOO: bar
  settings:
    email: [team@example.com]
  annotations:
    screwdriver.cd/cpu: HIGH

jobs:            # Job definitions
  main:
    requires: [~pr, ~commit]
    image: node:lts       # Override shared image
    steps:
      - install: npm install
      - test: npm test
    secrets:
      - NPM_TOKEN
    environment:
      NODE_ENV: test

subscribe:       # External repo subscription
  scmUrls:
    - git@github.com:user/repo.git: ['~commit', '~pr']

parameters:      # Pipeline-level parameters
  region: us-west-2
  deploy: ['no', 'yes']

cache:           # Cache configuration
  pipeline: [~/.npm]
  job:
    install: [node_modules/]
  event: [~/.gradle]

annotations:     # Pipeline-level annotations
  screwdriver.cd/restrictPR: fork
  screwdriver.cd/chainPR: true
  screwdriver.cd/pipelineDescription: "My pipeline"
```

### 3.2 Jobs

Every job must define either `steps` or a `template`. Key properties:

```yaml
jobs:
  my-job:
    requires: [~commit]          # Trigger condition
    image: node:18               # Docker image
    steps:                       # Ordered command list
      - init: npm install
      - test: npm test
      - teardown-cleanup: rm -rf tmp   # Runs regardless of build outcome
    environment:                 # Environment variables
      NODE_ENV: test
    secrets:                     # Secrets to inject as env vars
      - NPM_TOKEN
      - AWS_ACCESS_KEY
    annotations:                 # Job-level annotations
      screwdriver.cd/cpu: HIGH
      screwdriver.cd/ram: HIGH
      screwdriver.cd/timeout: 120
      screwdriver.cd/buildPeriodically: "H 0 * * *"
    settings:                    # Notification settings
      email:
        addresses: [team@example.com]
        statuses: [SUCCESS, FAILURE]
      slack:
        channels: ['#builds']
    sourcePaths: ['src/', 'package.json']  # Only trigger on changes to these paths
    blockedBy: [~deploy]         # Prevent concurrent execution
    freezeWindows:               # Prevent running during specified times (cron, UTC)
      - '* * ? 12 *'            # All of December
      - '* 0-8 ? * 1'           # Mondays midnight-8:59 AM
    cache:
      job: [node_modules/]
    parameters:
      region:
        value: us-west-2
        description: "AWS region"
```

### 3.3 Steps

- Steps are ordered key-value pairs: `step_name: shell_command`
- Environment variables persist between steps within the same job
- Default shell is `/bin/sh`; change to bash via `environment: { USER_SHELL_BIN: bash }`
- **Teardown steps:** Prefix with `teardown-` to run regardless of build outcome
- Steps from `shared` and job-level are merged (job overrides shared)

### 3.4 Requires Keyword and Workflow Graphs

The `requires` keyword defines the workflow DAG:

```yaml
# SCM Events (always prefixed with ~)
requires: [~commit]              # Trigger on commit to default branch
requires: [~pr]                  # Trigger on pull request
requires: [~tag]                 # Trigger on git tag
requires: [~release]             # Trigger on GitHub release
requires: [~commit:staging]      # Trigger on commit to 'staging' branch
requires: [~pr:main]             # Trigger on PR against 'main'
requires: [~commit:/^release-.*/]  # Regex branch matching
requires: [~tag:/^v1\.*/]         # Regex tag matching
requires: [~subscribe]           # Trigger from subscribed external repos

# Job Dependencies
requires: [main]                 # Run after 'main' succeeds (AND logic)
requires: [build, test]          # Run after BOTH 'build' AND 'test' succeed (join/fan-in)
requires: [~build, ~test]        # Run when EITHER 'build' OR 'test' succeeds (OR logic)

# Remote/Cross-Pipeline Triggers
requires: [~sd@456:publish]      # Trigger when job 'publish' in pipeline 456 completes (OR)
requires: [sd@456:build]         # AND join with remote pipeline job

# Mixed
requires: [~pr, ~commit, ~sd@456:publish]  # Multiple OR triggers
```

**Rule:** In a `requires` array, all tilde-prefixed (`~`) elements are ORs; all non-prefixed elements are ANDs. This allows fan-in (join) patterns.

### 3.5 Workflow Patterns

```yaml
# Linear: A -> B -> C
jobs:
  A: { requires: [~commit] }
  B: { requires: [A] }
  C: { requires: [B] }

# Fan-out: A -> B, A -> C (parallel)
jobs:
  A: { requires: [~commit] }
  B: { requires: [A] }
  C: { requires: [A] }

# Fan-in (join): B + C -> D
jobs:
  D: { requires: [B, C] }

# Diamond: A -> B,C -> D
jobs:
  A: { requires: [~commit] }
  B: { requires: [A] }
  C: { requires: [A] }
  D: { requires: [B, C] }

# Detached (manual-only, no requires):
jobs:
  manual-deploy:
    steps:
      - deploy: ./deploy.sh
```

### 3.6 Using Templates

```yaml
jobs:
  main:
    requires: [~pr, ~commit]
    template: screwdriver/build@stable     # Use a job template
    order: [setup, custom-step, teardown]  # Reorder steps
    steps:
      - custom-step: echo "my custom step"  # Add/override steps
```

### 3.7 Stages

Stages group related jobs for organizational/visual purposes:

```yaml
stages:
  deploy:
    jobs: [deploy-east, deploy-west]
    description: "Deploy to production"
  test:
    jobs: [unit-test, integration-test]
```

---

## 4. Authentication and Authorization

### 4.1 Authentication Methods

**OAuth (Primary):**
- Supports GitHub, GitHub Enterprise, GitLab, and Bitbucket.org
- Each SCM provider requires an OAuth Application configured with Client ID and Secret
- Login flow: `GET /v4/auth/login/{scmContext}` redirects to SCM provider, then back to `/v4/auth/token`
- Returns a JWT valid for 12 hours
- Multiple SCMs can be configured simultaneously using the scm-router module

**API Tokens:**
- Two types: User Access Tokens and Pipeline Access Tokens
- Exchange for JWT: `GET /v4/auth/token?api_token={YOUR_TOKEN}`
- JWT valid for 12 hours after exchange
- User tokens created in User Settings UI
- Pipeline tokens created in pipeline Secrets/Options tab
- Tokens show once at creation -- cannot be retrieved after leaving the page

**Guest Access:**
- `GET /v4/auth/login/guest`
- Read-only access to public information

**Build-scoped Tokens:**
- Builds automatically receive a JWT as the `$SD_TOKEN` environment variable
- Used for API calls within build steps (e.g., publishing templates/commands)

### 4.2 Authorization Model

Screwdriver mirrors the Git repository permission model:

| Role | Git Equivalent | Capabilities |
|------|---------------|--------------|
| Guest/Read | Public access | View pipelines, builds, logs |
| Collaborator/Write | Push access | Start/stop builds, view secrets list (not values) |
| Admin/Owner | Admin access | Create/delete pipelines, manage secrets, enable/disable jobs, manage tokens |

### 4.3 SCM Provider Configuration

Each provider requires in `config/local.yaml`:

**GitHub:**
```yaml
scm:
  plugin: github
  github:
    oauthClientId: YOUR_CLIENT_ID
    oauthClientSecret: YOUR_CLIENT_SECRET
    secret: WEBHOOK_SECRET
    # For GitHub Enterprise:
    gheHost: github.mycompany.com
    username: sd-buildbot
    email: sd-buildbot@mycompany.com
```

**GitLab:**
- Redirect URI: `https://YOUR_API/v4/auth/login/gitlab:gitlab.com/web`

**Bitbucket:**
- Callback URL: `https://YOUR_API/v4/auth/login/bitbucket:bitbucket.org/web`

### 4.4 Athenz Integration

Screwdriver does not have native Athenz integration documented in its public guides. However, Screwdriver was built at Yahoo/Verizon where Athenz originated, and some internal deployments may use Athenz for additional authorization layers. The public documentation relies entirely on Git-repository-based permissions.

### 4.5 JWT Details

- Algorithm: Configurable (typically RS256)
- Public key available at `GET /v4/auth/key` for external verification
- 12-hour expiration
- Contains user identity, scopes, and SCM context

---

## 5. Key Concepts

### 5.1 Templates

**Job Templates:** Reusable job configurations containing image, steps, and optional secrets/environment. Created via `sd-template.yaml`:

```yaml
namespace: myorg
name: node-build
version: '1.0.0'
description: Standard Node.js build
maintainer: team@example.com
config:
  image: node:18
  steps:
    - install: npm install
    - test: npm test
    - build: npm run build
```

- Published from within a Screwdriver build using `sd-cmd exec screwdriver/template-main@latest`
- Versioned with semantic versioning (auto-bumped on conflict)
- Tagged (e.g., `stable`, `latest`) for easier consumption
- Locked to specific versions for reproducibility
- Cannot be created/published from PR builds
- Pipeline that first creates the template owns it

**Pipeline Templates:** Define entire pipeline configurations that can be reused. Can customize: shared, jobs, cache, subscribe, parameters, annotations, stages.

### 5.2 Commands

Reusable executables shared across pipelines. Defined in `sd-command.yaml`:

```yaml
namespace: myorg
name: deploy
version: '1.0.0'
description: Deploy to production
maintainer: team@example.com
format: binary
binary:
  file: ./deploy.sh
```

**Formats supported:**
- `binary` -- Script or executable file
- `habitat` (remote) -- Habitat package
- `habitat` (local) -- Local .hart file
- `docker` -- Docker image-based

**Usage in steps:** `sd-cmd exec myorg/deploy@stable --env production`

**Lifecycle:** Validate -> Publish -> Tag -> Use
- `sd-cmd validate -f sd-command.yaml`
- `sd-cmd publish -f sd-command.yaml -t latest`
- `sd-cmd promote myorg/deploy 1.0.0 stable`

### 5.3 Annotations

Freeform key-value metadata that configures build behavior. Two scopes:

**Pipeline-level annotations:**
- `screwdriver.cd/restrictPR: fork|all|branch|none` -- Control PR job restrictions
- `screwdriver.cd/chainPR: true|false` -- Extend PR jobs to downstream jobs
- `screwdriver.cd/pipelineDescription: "text"` -- Display description on pipeline page
- `screwdriver.cd/useDeployKey: true|false` -- Enable deploy key for AWS builds

**Job-level annotations:**
- `screwdriver.cd/cpu: MICRO|LOW|HIGH|TURBO` -- CPU allocation
- `screwdriver.cd/ram: MICRO|LOW|HIGH|TURBO` -- Memory allocation
- `screwdriver.cd/timeout: 120` -- Build timeout in minutes (default 90)
- `screwdriver.cd/buildPeriodically: "H 0 * * *"` -- Cron schedule (H = hash-based jitter)
- `screwdriver.cd/buildCluster: cluster-name` -- Target build cluster
- `screwdriver.cd/executor: executor-type` -- Specific executor
- `screwdriver.cd/collapseBuilds: true|false` -- Collapse queued builds during freeze
- `screwdriver.cd/dockerEnabled: true|false` -- Docker-in-Docker
- `screwdriver.cd/dockerCpu: MICRO|LOW|HIGH|TURBO` -- DinD CPU
- `screwdriver.cd/dockerRam: MICRO|LOW|HIGH|TURBO` -- DinD memory
- `screwdriver.cd/coverageScope: pipeline|job` -- Coverage scope
- `screwdriver.cd/displayName: "Custom Name"` -- Override job name in graph
- `screwdriver.cd/mergeSharedSteps: true|false` -- Merge template steps
- `screwdriver.cd/manualStartEnabled: true|false` -- Allow manual UI start (default true)
- `screwdriver.cd/terminationGracePeriodSeconds: 60` -- Teardown grace period (max 120)
- `screwdriver.cd/blockedBySameJob: true|false` -- Allow same-job concurrency
- `screwdriver.cd/blockedBySameJobWaitTime: 5` -- Wait time between same-job builds (minutes)
- `screwdriver.cd/jobDisabledByDefault: true|false` -- Disable job on creation
- `screwdriver.cd/virtualJob: true|false` -- Skip execution, auto-SUCCESS
- `screwdriver.cd/repoManifest: "git-url"` -- Multi-repo manifest

### 5.4 Frozen Builds (Freeze Windows)

Freeze windows prevent jobs from running during specified time periods, defined using cron expressions in UTC:

```yaml
jobs:
  deploy:
    freezeWindows:
      - '* * ? 12 *'           # All of December
      - '* 0-8 ? * 1'          # Mondays midnight to 8:59 AM UTC
      - '* * ? * 0,6,7'        # Weekends
      - '* 17-23,0-8 ? * *'    # Outside business hours
```

**Collapse behavior:** When multiple builds are triggered during a freeze window, they collapse into a single build that runs when the window ends, using the latest commit. Disable with annotation `screwdriver.cd/collapseBuilds: false`.

### 5.5 Workflow Graphs

The workflow graph is a directed acyclic graph (DAG) that Screwdriver computes from all `requires` declarations. Key properties:

- **Stored on the pipeline model** as `workflowGraph` after sync
- **Fan-out:** One job triggering multiple downstream jobs (parallel execution)
- **Fan-in (join):** Multiple jobs must complete before a downstream job starts (AND logic)
- **OR triggers:** Any single upstream completion triggers the downstream job (tilde prefix)
- **Remote triggers:** Cross-pipeline dependencies via `~sd@{pipelineId}:{jobName}`
- **Virtual jobs:** Jobs with `screwdriver.cd/virtualJob: true` pass through with SUCCESS status without executing
- **Detached jobs:** Jobs without `requires` are not part of the workflow graph and must be started manually

### 5.6 External Triggers

Jobs can be triggered by events from other pipelines:

```yaml
# In pipeline 789:
jobs:
  downstream:
    requires: [~sd@456:publish]   # OR trigger from pipeline 456
    # or
    requires: [sd@456:build, local-test]  # AND join with remote + local
```

**Subscribe triggers** allow listening to commits/PRs from external repositories:

```yaml
subscribe:
  scmUrls:
    - git@github.com:org/lib.git: ['~commit']
jobs:
  rebuild:
    requires: [~subscribe]
```

### 5.7 Metadata

Key-value store for passing data between builds and jobs:

- **Set:** `meta set key value` or `meta set key.nested value`
- **Get:** `meta get key`
- Metadata persists across jobs within the same event
- Can be pre-populated when creating events via POST /v4/events

### 5.8 Build Clusters

Multiple compute clusters can be configured, allowing jobs to target specific clusters via annotation. Useful for multi-region or multi-cloud deployments.

### 5.9 Collections

User-defined groupings of pipelines for organizational purposes. Each user manages their own collections through the UI or API.

---

## 6. Real-Time Features

### 6.1 Current Architecture (Polling-Based)

Screwdriver does **not** use WebSocket or SSE for real-time build updates in its standard deployment. The architecture is:

1. **Build logs:** The launcher container posts log lines to a log service (Fluentd-like aggregator), which periodically flushes to S3. The API reads logs from S3 and returns them to the UI.

2. **Log endpoint:** `GET /v4/builds/{id}/steps/{name}/logs?from={lineNumber}&pages={numPages}&sort={order}`
   - `from` -- Line number to start from (enables incremental fetching)
   - `pages` -- Number of 100-line pages to return
   - `sort` -- `ascending` or `descending`

3. **Build status:** The UI polls `GET /v4/builds/{id}` or `GET /v4/builds/statuses?jobIds=...` to check for status changes.

4. **In-progress vs. completed:**
   - Running builds: Logs returned in chunks as lines are written; UI must poll with incrementing `from` parameter
   - Completed builds: All log lines available at once

### 6.2 No Native SSE/WebSocket

The Screwdriver API (Hapi.js) does not expose SSE or WebSocket endpoints in the public codebase. Build monitoring requires client-side polling.

### 6.3 Implications for a Build Monitor

To build a real-time build monitoring dashboard, you would need to:

- **Poll** `GET /v4/pipelines/{id}/events` for new events
- **Poll** `GET /v4/events/{id}/builds` for build status within events
- **Poll** `GET /v4/builds/{id}/steps/{name}/logs?from=N` for live log streaming
- **Use** `GET /v4/builds/statuses?jobIds=1&jobIds=2&numBuilds=3` for efficient bulk status checks
- Consider implementing your own SSE/WebSocket layer on top of API polling
- Respect the 12-hour JWT expiration for token refresh

### 6.4 Log Store Service

Screwdriver uses a separate **Store** service (`store.screwdriver.cd`) that can be backed by:
- Amazon S3
- Local disk
- Other configurable backends

The store handles build artifacts and logs. Cache strategy is configurable (`s3` or `disk`), and cache operations route to the store or queue service accordingly.

---

## Appendix: Environment Variables Available in Builds

Screwdriver injects numerous environment variables into every build:

| Variable | Description |
|----------|-------------|
| `$SD_TOKEN` | Build-scoped JWT for API calls |
| `$SD_API_URL` | API server URL |
| `$SD_STORE_URL` | Store server URL |
| `$SD_BUILD_ID` | Current build ID |
| `$SD_JOB_ID` | Current job ID |
| `$SD_JOB_NAME` | Current job name |
| `$SD_PIPELINE_ID` | Current pipeline ID |
| `$SD_PIPELINE_NAME` | Pipeline name (org/repo) |
| `$SD_EVENT_ID` | Current event ID |
| `$SD_ARTIFACTS_DIR` | Directory for build artifacts |
| `$SD_META_DIR` | Directory for metadata |
| `$SD_ROOT_DIR` | Source code checkout directory |
| `$SD_SOURCE_DIR` | Source directory (rootDir-aware) |
| `$SD_CONFIG_DIR` | Location of screwdriver.yaml |

---

## Appendix: Datastore and Executor Options

**Datastores:** PostgreSQL, MySQL, SQLite (all via Sequelize ORM)

**Executors:** Kubernetes, Docker, Nomad

**SCM Providers:** GitHub/GHE, GitLab, Bitbucket.org (via scm-router for multi-SCM)
