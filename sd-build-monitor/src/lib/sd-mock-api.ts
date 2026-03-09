// Mock Screwdriver API matching real /v4/ endpoint structure
// Ready for drop-in replacement with actual SD API calls

import type {
  SDPipeline,
  SDJob,
  SDBuild,
  SDEvent,
  SDStep,
  SDLogLine,
  SDWorkflowGraph,
  SDBuildStatus,
} from "./sd-types";

const now = () => new Date().toISOString();
const minsAgo = (m: number) => new Date(Date.now() - m * 60000).toISOString();

// ── Workflow Graphs (matching real SD structure) ──────────────────

const uiWorkflowGraph: SDWorkflowGraph = {
  nodes: [
    { name: "~commit" },
    { name: "~pr" },
    { name: "main", id: 101, displayName: "Main Build" },
    { name: "test", id: 102, displayName: "Unit Tests" },
    { name: "lint", id: 103 },
    { name: "build", id: 104, displayName: "Production Build" },
    { name: "publish", id: 105 },
    { name: "deploy-stage", id: 106, displayName: "Deploy Staging" },
  ],
  edges: [
    { src: "~commit", dest: "main" },
    { src: "~pr", dest: "main" },
    { src: "main", dest: "test" },
    { src: "main", dest: "lint" },
    { src: "test", dest: "build", join: true },
    { src: "lint", dest: "build", join: true },
    { src: "build", dest: "publish" },
    { src: "publish", dest: "deploy-stage" },
  ],
};

const apiWorkflowGraph: SDWorkflowGraph = {
  nodes: [
    { name: "~commit" },
    { name: "main", id: 201 },
    { name: "integration", id: 202, displayName: "Integration Tests" },
    { name: "security-scan", id: 203, displayName: "Security Scan" },
    { name: "publish", id: 204 },
  ],
  edges: [
    { src: "~commit", dest: "main" },
    { src: "main", dest: "integration" },
    { src: "main", dest: "security-scan" },
    { src: "integration", dest: "publish", join: true },
    { src: "security-scan", dest: "publish", join: true },
  ],
};

const launcherWorkflowGraph: SDWorkflowGraph = {
  nodes: [
    { name: "~commit" },
    { name: "main", id: 301 },
    { name: "docker-build", id: 302, displayName: "Docker Build" },
    { name: "deploy-canary", id: 303, displayName: "Canary Deploy" },
    { name: "promote", id: 304, displayName: "Promote to Prod" },
  ],
  edges: [
    { src: "~commit", dest: "main" },
    { src: "main", dest: "docker-build" },
    { src: "docker-build", dest: "deploy-canary" },
    { src: "deploy-canary", dest: "promote" },
  ],
};

const modelsWorkflowGraph: SDWorkflowGraph = {
  nodes: [
    { name: "~commit" },
    { name: "~pr" },
    { name: "main", id: 401 },
    { name: "validate", id: 402, displayName: "Schema Validation" },
    { name: "publish", id: 403 },
  ],
  edges: [
    { src: "~commit", dest: "main" },
    { src: "~pr", dest: "main" },
    { src: "main", dest: "validate" },
    { src: "validate", dest: "publish" },
  ],
};

// ── Mock Pipelines ───────────────────────────────────────────────

export const mockSDPipelines: SDPipeline[] = [
  {
    id: 1001,
    name: "screwdriver-cd/ui",
    scmUri: "github.com:12345:master",
    scmRepo: {
      branch: "main",
      name: "screwdriver-cd/ui",
      url: "https://github.com/screwdriver-cd/ui",
      rootDir: "",
    },
    scmContext: "github:github.com",
    createTime: "2024-01-15T00:00:00Z",
    admins: { mojombo: true },
    workflowGraph: uiWorkflowGraph,
    annotations: { "screwdriver.cd/cpu": "HIGH", "screwdriver.cd/ram": "HIGH" },
  },
  {
    id: 1002,
    name: "screwdriver-cd/api",
    scmUri: "github.com:12346:master",
    scmRepo: {
      branch: "main",
      name: "screwdriver-cd/api",
      url: "https://github.com/screwdriver-cd/api",
      rootDir: "",
    },
    scmContext: "github:github.com",
    createTime: "2024-01-10T00:00:00Z",
    admins: { d2h: true },
    workflowGraph: apiWorkflowGraph,
    annotations: {},
  },
  {
    id: 1003,
    name: "screwdriver-cd/launcher",
    scmUri: "github.com:12347:master",
    scmRepo: {
      branch: "main",
      name: "screwdriver-cd/launcher",
      url: "https://github.com/screwdriver-cd/launcher",
      rootDir: "",
    },
    scmContext: "github:github.com",
    createTime: "2024-02-01T00:00:00Z",
    admins: { tkyi: true },
    workflowGraph: launcherWorkflowGraph,
    annotations: { "screwdriver.cd/dockerEnabled": "true" },
  },
  {
    id: 1004,
    name: "screwdriver-cd/models",
    scmUri: "github.com:12348:master",
    scmRepo: {
      branch: "main",
      name: "screwdriver-cd/models",
      url: "https://github.com/screwdriver-cd/models",
      rootDir: "",
    },
    scmContext: "github:github.com",
    createTime: "2024-03-01T00:00:00Z",
    admins: { petey: true },
    workflowGraph: modelsWorkflowGraph,
    annotations: {},
  },
];

// ── Mock screwdriver.yaml content per pipeline ───────────────────

export const mockScrewdriverYamls: Record<number, string> = {
  1001: `shared:
  image: node:18-alpine
  environment:
    NODE_ENV: production

annotations:
  screwdriver.cd/cpu: HIGH
  screwdriver.cd/ram: HIGH

jobs:
  main:
    requires: [~commit, ~pr]
    steps:
      - install: npm ci --production=false
      - test: npm test -- --coverage
      - build: npm run build
    secrets:
      - NPM_TOKEN

  test:
    requires: [main]
    annotations:
      screwdriver.cd/displayName: "Unit Tests"
    steps:
      - install: npm ci
      - test: npm test -- --coverage --ci
      - report: npx codecov

  lint:
    requires: [main]
    steps:
      - install: npm ci
      - lint: npm run lint
      - typecheck: npx tsc --noEmit

  build:
    requires: [test, lint]
    annotations:
      screwdriver.cd/displayName: "Production Build"
    steps:
      - install: npm ci
      - build: npm run build
      - bundle-analysis: npx next-bundle-analyzer

  publish:
    requires: [build]
    steps:
      - install: npm ci
      - publish: npm publish --tag latest
    secrets:
      - NPM_TOKEN
      - GITHUB_TOKEN

  deploy-stage:
    requires: [publish]
    annotations:
      screwdriver.cd/displayName: "Deploy Staging"
    steps:
      - deploy: kubectl apply -f k8s/staging/
      - verify: curl -sf https://staging.screwdriver.cd/health
    secrets:
      - K8S_TOKEN`,

  1002: `shared:
  image: node:18
  environment:
    NODE_ENV: test

jobs:
  main:
    requires: [~commit]
    steps:
      - install: npm ci
      - lint: npm run lint
      - test: npm test -- --coverage
      - build: npm run build

  integration:
    requires: [main]
    annotations:
      screwdriver.cd/displayName: "Integration Tests"
      screwdriver.cd/timeout: 30
    steps:
      - install: npm ci
      - db-setup: npm run db:migrate
      - test: npm run test:integration
    secrets:
      - DATABASE_URL
      - REDIS_URL

  security-scan:
    requires: [main]
    annotations:
      screwdriver.cd/displayName: "Security Scan"
    steps:
      - audit: npm audit --production
      - snyk: npx snyk test
      - license-check: npx license-checker --production
    secrets:
      - SNYK_TOKEN

  publish:
    requires: [integration, security-scan]
    steps:
      - install: npm ci
      - version: npm version patch --no-git-tag-version
      - publish: npm publish
    secrets:
      - NPM_TOKEN`,

  1003: `shared:
  image: golang:1.21-alpine
  environment:
    CGO_ENABLED: "0"

annotations:
  screwdriver.cd/dockerEnabled: true

jobs:
  main:
    requires: [~commit]
    steps:
      - deps: go mod download
      - vet: go vet ./...
      - test: go test -v -race ./...
      - build: go build -o launcher ./cmd/launcher

  docker-build:
    requires: [main]
    annotations:
      screwdriver.cd/displayName: "Docker Build"
    steps:
      - build: docker build -t screwdriver/launcher:\${SD_BUILD_ID} .
      - scan: trivy image screwdriver/launcher:\${SD_BUILD_ID}
      - push: docker push screwdriver/launcher:\${SD_BUILD_ID}
    secrets:
      - DOCKER_USER
      - DOCKER_PASS

  deploy-canary:
    requires: [docker-build]
    annotations:
      screwdriver.cd/displayName: "Canary Deploy"
    steps:
      - deploy: kubectl set image deployment/launcher launcher=screwdriver/launcher:\${SD_BUILD_ID} -n canary
      - wait: kubectl rollout status deployment/launcher -n canary --timeout=300s
      - smoke: curl -sf https://canary.launcher.screwdriver.cd/health
    secrets:
      - K8S_TOKEN

  promote:
    requires: [deploy-canary]
    annotations:
      screwdriver.cd/displayName: "Promote to Prod"
      screwdriver.cd/freezeWindows: ["* * ? * MON-FRI 18-6 *"]
    steps:
      - promote: kubectl set image deployment/launcher launcher=screwdriver/launcher:\${SD_BUILD_ID} -n production
      - verify: kubectl rollout status deployment/launcher -n production --timeout=600s
    secrets:
      - K8S_TOKEN`,

  1004: `shared:
  image: node:18-alpine

jobs:
  main:
    requires: [~commit, ~pr]
    steps:
      - install: npm ci
      - lint: npm run lint
      - test: npm test -- --coverage
      - build: npm run build

  validate:
    requires: [main]
    annotations:
      screwdriver.cd/displayName: "Schema Validation"
    steps:
      - install: npm ci
      - validate: npm run validate:schemas
      - compatibility: npm run test:backwards-compat
      - docs: npm run generate:docs

  publish:
    requires: [validate]
    steps:
      - install: npm ci
      - version: npm version patch --no-git-tag-version
      - publish: npm publish --access public
    secrets:
      - NPM_TOKEN`,
};

// ── Mock Builds with Steps ───────────────────────────────────────

function makeSDSteps(status: SDBuildStatus): SDStep[] {
  const steps: SDStep[] = [
    {
      name: "sd-setup-launcher",
      startTime: minsAgo(10),
      endTime: minsAgo(9),
      code: 0,
      lines: 12,
      command: "sd-setup-launcher --type=launcher",
    },
    {
      name: "sd-setup-scm",
      startTime: minsAgo(9),
      endTime: minsAgo(8),
      code: 0,
      lines: 8,
      command: "git clone --depth 50 ...",
    },
    {
      name: "install",
      startTime: minsAgo(8),
      endTime: minsAgo(6),
      code: 0,
      lines: 45,
      command: "npm ci --production=false",
    },
    {
      name: "test",
      startTime: status === "RUNNING" ? minsAgo(6) : minsAgo(6),
      endTime:
        status === "RUNNING"
          ? undefined
          : status === "FAILURE"
          ? minsAgo(4)
          : minsAgo(3),
      code: status === "FAILURE" ? 1 : status === "RUNNING" ? undefined : 0,
      lines: status === "RUNNING" ? 87 : 156,
      command: "npm test -- --coverage",
    },
    {
      name: "build",
      startTime: status === "SUCCESS" ? minsAgo(3) : undefined,
      endTime: status === "SUCCESS" ? minsAgo(1) : undefined,
      code: status === "SUCCESS" ? 0 : undefined,
      lines: status === "SUCCESS" ? 34 : 0,
      command: "npm run build",
    },
    {
      name: "sd-teardown-screwdriver-artifact-bookend",
      startTime: status === "SUCCESS" ? minsAgo(1) : undefined,
      endTime: status === "SUCCESS" ? now() : undefined,
      code: status === "SUCCESS" ? 0 : undefined,
      lines: status === "SUCCESS" ? 5 : 0,
      command: "store-artifacts",
    },
  ];
  return steps;
}

// Helper to compute duration from steps
function computeDuration(steps: SDStep[]): number | undefined {
  const first = steps.find((s) => s.startTime);
  const last = [...steps].reverse().find((s) => s.endTime);
  if (!first?.startTime || !last?.endTime) return undefined;
  return Math.floor(
    (new Date(last.endTime).getTime() - new Date(first.startTime).getTime()) / 1000
  );
}

export const mockSDBuilds: Record<number, SDBuild[]> = {
  1001: [
    {
      id: 5001,
      jobId: 101,
      eventId: 9001,
      number: 5001,
      status: "RUNNING",
      startTime: minsAgo(10),
      createTime: minsAgo(11),
      meta: { "meta.version": "3.2.1" },
      steps: makeSDSteps("RUNNING"),
      commit: {
        sha: "a3f7c2d",
        message: "feat: add pipeline drag-and-drop reordering",
        author: { name: "Tom Preston-Werner", username: "mojombo" },
      },
    },
  ],
  1002: [
    {
      id: 4892,
      jobId: 201,
      eventId: 9002,
      number: 4892,
      status: "SUCCESS",
      startTime: minsAgo(25),
      endTime: minsAgo(15),
      createTime: minsAgo(26),
      duration: 600,
      meta: { "meta.version": "4.1.0" },
      steps: makeSDSteps("SUCCESS"),
      commit: {
        sha: "e9b1f4a",
        message: "fix: resolve token refresh race condition",
        author: { name: "Derek Hou", username: "d2h" },
      },
    },
  ],
  1003: [
    {
      id: 3320,
      jobId: 301,
      eventId: 9003,
      number: 3320,
      status: "FAILURE",
      statusMessage: "test step failed with exit code 1",
      startTime: minsAgo(12),
      endTime: minsAgo(5),
      createTime: minsAgo(13),
      duration: 420,
      meta: { "meta.version": "1.8.5" },
      steps: makeSDSteps("FAILURE"),
      commit: {
        sha: "7c4e8f1",
        message: "chore: upgrade go dependencies to latest",
        author: { name: "Tiffany Kyi", username: "tkyi" },
      },
    },
  ],
  1004: [
    {
      id: 2210,
      jobId: 401,
      eventId: 9004,
      number: 2210,
      status: "RUNNING",
      startTime: minsAgo(6),
      createTime: minsAgo(7),
      meta: { "meta.version": "2.0.0-beta.3" },
      steps: makeSDSteps("RUNNING"),
      commit: {
        sha: "1d9a3e6",
        message: "feat: add validation for templateTag schema",
        author: { name: "Pete Skyrme", username: "petey" },
      },
    },
  ],
};

// ── Mock Log Lines ───────────────────────────────────────────────

const LOG_BANK: Record<string, string[]> = {
  "sd-setup-launcher": [
    "Setting up build environment...",
    "Pulling docker image: node:18-alpine",
    "Layer 1/5: sha256:abc123 already exists",
    "Layer 2/5: sha256:def456 pulling...",
    "Layer 3/5: sha256:ghi789 pulling...",
    "Layer 4/5: sha256:jkl012 extracting...",
    "Layer 5/5: sha256:mno345 complete",
    "Image pulled successfully in 23.4s",
    "Starting container sd-bld-5001...",
    "Workspace mounted at /sd/workspace",
    "Build cache restored (42MB)",
    "Environment ready",
  ],
  "sd-setup-scm": [
    "Cloning repository...",
    "$ git clone --depth 50 https://github.com/screwdriver-cd/ui",
    "Cloning into '/sd/workspace/src'...",
    "Checking out branch: feature/dnd-pipelines",
    "$ git checkout a3f7c2d",
    "HEAD is now at a3f7c2d feat: add pipeline drag-and-drop",
    "Submodule update...",
    "SCM setup complete",
  ],
  install: [
    "$ npm ci --production=false",
    "npm warn deprecated inflight@1.0.6: This module is not supported",
    "npm warn deprecated rimraf@3.0.2: Rimraf versions prior to v4 are no longer supported",
    "npm warn deprecated glob@7.2.3: Glob versions prior to v9 are no longer supported",
    "",
    "added 1,247 packages, and audited 1,248 packages in 32s",
    "",
    "182 packages are looking for funding",
    "  run `npm fund` for details",
    "",
    "found 0 vulnerabilities",
  ],
  test: [
    "$ npm test -- --coverage",
    "",
    " PASS  src/lib/utils.test.ts (2.3s)",
    " PASS  src/components/Button.test.tsx (1.1s)",
    " PASS  src/hooks/useAuth.test.ts (0.8s)",
    " PASS  src/api/routes.test.ts (3.2s)",
    " PASS  src/services/pipeline.test.ts (1.5s)",
    " PASS  src/services/build.test.ts (2.1s)",
    " PASS  src/components/PipelineCard.test.tsx (1.8s)",
    " PASS  src/components/StepViewer.test.tsx (0.9s)",
    "",
    "Test Suites:  42 passed, 42 total",
    "Tests:        248 passed, 248 total",
    "Snapshots:    12 passed, 12 total",
    "Time:         8.432 s",
    "Ran all test suites.",
    "",
    "-----------------|---------|----------|---------|---------|",
    "File             | % Stmts | % Branch | % Funcs | % Lines |",
    "-----------------|---------|----------|---------|---------|",
    "All files        |   87.34 |    82.15 |   91.02 |   86.98 |",
    "-----------------|---------|----------|---------|---------|",
  ],
  build: [
    "$ npm run build",
    "",
    "Creating an optimized production build...",
    "Compiling TypeScript...",
    "info  - Checking validity of types...",
    "info  - Creating optimized production build...",
    "",
    "Route (app)                    Size  First Load JS",
    "┌ ○ /                          5.2 kB     89.1 kB",
    "├ ○ /dashboard                 12.4 kB    96.3 kB",
    "├ ○ /api/pipelines             0 B        83.9 kB",
    "├ λ /api/builds                0 B        83.9 kB",
    "└ ○ /_not-found                0 B        83.9 kB",
    "",
    "○  (Static)   prerendered as static content",
    "λ  (Dynamic)  server-rendered on demand",
    "",
    "✓ Build completed in 18.2s",
  ],
  "sd-teardown-screwdriver-artifact-bookend": [
    "Storing artifacts...",
    "Uploading coverage/lcov.info (245KB)",
    "Uploading build/output.tar.gz (12.4MB)",
    "Artifacts stored successfully",
    "Teardown complete",
  ],
};

const FAILURE_LOGS: Record<string, string[]> = {
  test: [
    "$ npm test -- --coverage",
    "",
    " PASS  src/lib/utils.test.ts (2.3s)",
    " PASS  src/components/Button.test.tsx (1.1s)",
    " FAIL  src/utils/parser.test.ts (3.1s)",
    "",
    "  ● parseConfig › should handle nested objects",
    "",
    '    expect(received).toEqual(expected) // deep equality',
    "",
    "    Expected: {\"nested\": true, \"deep\": {\"value\": 42}}",
    "    Received: undefined",
    "",
    "      14 |   it('should handle nested objects', () => {",
    "      15 |     const result = parseConfig(nestedInput);",
    "    > 16 |     expect(result).toEqual({ nested: true, deep: { value: 42 } });",
    "         |                    ^",
    "      17 |   });",
    "",
    "      at Object.<anonymous> (src/utils/parser.test.ts:16:20)",
    "",
    " PASS  src/api/routes.test.ts (3.2s)",
    "",
    "Test Suites:  1 failed, 41 passed, 42 total",
    "Tests:        1 failed, 247 passed, 248 total",
    "Snapshots:    12 passed, 12 total",
    "Time:         9.102 s",
    "",
    "npm ERR! Test failed. See above for more details.",
  ],
};

export function getLogsForStep(
  stepName: string,
  buildStatus: SDBuildStatus
): SDLogLine[] {
  const lines =
    buildStatus === "FAILURE" && FAILURE_LOGS[stepName]
      ? FAILURE_LOGS[stepName]
      : LOG_BANK[stepName] ?? [`Running ${stepName}...`, `${stepName} complete`];

  const baseTime = Date.now() - 600000;
  return lines.map((m, i) => ({
    t: baseTime + i * 1200,
    m,
    n: i,
  }));
}

// ── Mock Metrics Data ────────────────────────────────────────────

export interface BuildMetric {
  buildId: number;
  duration: number; // seconds
  status: SDBuildStatus;
  timestamp: string;
  jobName: string;
}

export function getMockMetrics(pipelineId: number): BuildMetric[] {
  const statuses: SDBuildStatus[] = [
    "SUCCESS", "SUCCESS", "FAILURE", "SUCCESS", "SUCCESS",
    "SUCCESS", "FAILURE", "SUCCESS", "SUCCESS", "SUCCESS",
    "SUCCESS", "SUCCESS", "SUCCESS", "FAILURE", "SUCCESS",
    "SUCCESS", "SUCCESS", "SUCCESS", "SUCCESS", "SUCCESS",
  ];

  return statuses.map((status, i) => ({
    buildId: pipelineId * 100 + i,
    duration: Math.floor(180 + Math.random() * 420 + (status === "FAILURE" ? -80 : 0)),
    status,
    timestamp: new Date(
      Date.now() - (statuses.length - i) * 3600000
    ).toISOString(),
    jobName: "main",
  }));
}
