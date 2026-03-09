export type BuildStatus = "RUNNING" | "SUCCESS" | "FAILURE" | "QUEUED" | "ABORTED" | "COLLAPSED";

export interface BuildStep {
  id: string;
  name: string;
  status: BuildStatus;
  startTime: string;
  endTime?: string;
  duration?: number; // seconds
  command?: string;
  logLines?: string[];
}

export interface Job {
  id: string;
  name: string;
  status: BuildStatus;
  startTime: string;
  endTime?: string;
  duration?: number;
  steps: BuildStep[];
}

export interface Build {
  id: string;
  jobId: string;
  buildNumber: number;
  status: BuildStatus;
  commit: {
    sha: string;
    message: string;
    author: string;
    branch: string;
    prNumber?: number;
  };
  startTime: string;
  endTime?: string;
  duration?: number;
  steps: BuildStep[];
}

export interface Pipeline {
  id: string;
  name: string;
  scmUrl: string;
  branch: string;
  jobs: Job[];
  builds: Build[];
  lastRunTime: string;
}

const now = new Date();
const mins = (m: number) => new Date(now.getTime() - m * 60000).toISOString();
const secs = (s: number) => new Date(now.getTime() - s * 1000).toISOString();

function makeSteps(status: BuildStatus, jobName: string): BuildStep[] {
  const steps: BuildStep[] = [
    {
      id: `${jobName}-setup`,
      name: "sd-setup-launcher",
      status: "SUCCESS",
      startTime: mins(10),
      endTime: mins(9),
      duration: 45,
      command: "sd-setup-launcher --type=launcher",
      logLines: [
        "Setting up build environment...",
        "Pulling docker image: node:18-alpine",
        "Image pulled successfully",
        "Starting container...",
        "Container started: sd-12345",
      ],
    },
    {
      id: `${jobName}-install`,
      name: "install",
      status: "SUCCESS",
      startTime: mins(9),
      endTime: mins(7),
      duration: 120,
      command: "npm ci --production=false",
      logLines: [
        "npm ci --production=false",
        "added 1247 packages in 95s",
        "182 packages are looking for funding",
      ],
    },
    {
      id: `${jobName}-lint`,
      name: "lint",
      status: status === "RUNNING" ? "RUNNING" : "SUCCESS",
      startTime: mins(7),
      endTime: status === "RUNNING" ? undefined : mins(6),
      duration: status === "RUNNING" ? undefined : 55,
      command: "npm run lint",
      logLines: [
        "Running ESLint...",
        "✓ 234 files checked",
        ...(status === "RUNNING" ? ["Checking file 189/234..."] : ["No warnings or errors found"]),
      ],
    },
    {
      id: `${jobName}-test`,
      name: "test",
      status: status === "RUNNING" ? "QUEUED" : status === "FAILURE" ? "FAILURE" : "SUCCESS",
      startTime: status === "RUNNING" ? "" : mins(6),
      endTime: status === "RUNNING" || status === "FAILURE" ? undefined : mins(3),
      duration: status === "SUCCESS" ? 180 : undefined,
      command: "npm test -- --coverage",
      logLines:
        status === "FAILURE"
          ? [
              "FAIL src/utils/parser.test.ts",
              "  ● parseConfig › should handle nested objects",
              "    Expected: {nested: true}",
              "    Received: undefined",
              "",
              "Tests: 1 failed, 247 passed, 248 total",
            ]
          : ["Running tests...", "Tests: 248 passed, 248 total", "Coverage: 87.3%"],
    },
    {
      id: `${jobName}-build`,
      name: "build",
      status: status === "RUNNING" || status === "FAILURE" ? "QUEUED" : "SUCCESS",
      startTime: status === "SUCCESS" ? mins(3) : "",
      endTime: status === "SUCCESS" ? mins(1) : undefined,
      duration: status === "SUCCESS" ? 130 : undefined,
      command: "npm run build",
      logLines: ["Building production bundle...", "Build completed successfully"],
    },
    {
      id: `${jobName}-publish`,
      name: "publish",
      status: status === "SUCCESS" ? "SUCCESS" : "QUEUED",
      startTime: status === "SUCCESS" ? mins(1) : "",
      endTime: status === "SUCCESS" ? secs(10) : undefined,
      duration: status === "SUCCESS" ? 50 : undefined,
      command: "npm publish --tag latest",
      logLines: ["Publishing to npm registry...", "Published @company/service@2.4.1"],
    },
  ];
  return steps;
}

export const mockPipelines: Pipeline[] = [
  {
    id: "pipeline-1001",
    name: "screwdriver-cd/ui",
    scmUrl: "https://github.com/screwdriver-cd/ui",
    branch: "main",
    lastRunTime: mins(2),
    jobs: [
      { id: "job-main", name: "main", status: "RUNNING", startTime: mins(10), steps: makeSteps("RUNNING", "ui-main") },
      { id: "job-publish", name: "publish", status: "QUEUED", startTime: "", steps: [] },
      { id: "job-deploy-stage", name: "deploy-stage", status: "QUEUED", startTime: "", steps: [] },
    ],
    builds: [
      {
        id: "build-5001",
        jobId: "job-main",
        buildNumber: 5001,
        status: "RUNNING",
        commit: {
          sha: "a3f7c2d",
          message: "feat: add pipeline drag-and-drop reordering",
          author: "mojombo",
          branch: "feature/dnd-pipelines",
          prNumber: 342,
        },
        startTime: mins(10),
        duration: undefined,
        steps: makeSteps("RUNNING", "ui-main"),
      },
    ],
  },
  {
    id: "pipeline-1002",
    name: "screwdriver-cd/api",
    scmUrl: "https://github.com/screwdriver-cd/api",
    branch: "main",
    lastRunTime: mins(15),
    jobs: [
      { id: "job-main-api", name: "main", status: "SUCCESS", startTime: mins(25), endTime: mins(15), steps: makeSteps("SUCCESS", "api-main") },
      { id: "job-integration", name: "integration-test", status: "SUCCESS", startTime: mins(15), endTime: mins(8), steps: makeSteps("SUCCESS", "api-integration") },
      { id: "job-publish-api", name: "publish", status: "SUCCESS", startTime: mins(8), endTime: mins(5), steps: makeSteps("SUCCESS", "api-publish") },
    ],
    builds: [
      {
        id: "build-4892",
        jobId: "job-main-api",
        buildNumber: 4892,
        status: "SUCCESS",
        commit: {
          sha: "e9b1f4a",
          message: "fix: resolve token refresh race condition",
          author: "d2h",
          branch: "main",
        },
        startTime: mins(25),
        endTime: mins(15),
        duration: 600,
        steps: makeSteps("SUCCESS", "api-main"),
      },
    ],
  },
  {
    id: "pipeline-1003",
    name: "screwdriver-cd/launcher",
    scmUrl: "https://github.com/screwdriver-cd/launcher",
    branch: "main",
    lastRunTime: mins(5),
    jobs: [
      { id: "job-main-launcher", name: "main", status: "FAILURE", startTime: mins(12), endTime: mins(5), steps: makeSteps("FAILURE", "launcher-main") },
      { id: "job-docker", name: "docker-build", status: "QUEUED", startTime: "", steps: [] },
    ],
    builds: [
      {
        id: "build-3320",
        jobId: "job-main-launcher",
        buildNumber: 3320,
        status: "FAILURE",
        commit: {
          sha: "7c4e8f1",
          message: "chore: upgrade go dependencies to latest",
          author: "tkyi",
          branch: "chore/dep-upgrade",
          prNumber: 218,
        },
        startTime: mins(12),
        endTime: mins(5),
        duration: 420,
        steps: makeSteps("FAILURE", "launcher-main"),
      },
    ],
  },
  {
    id: "pipeline-1004",
    name: "screwdriver-cd/models",
    scmUrl: "https://github.com/screwdriver-cd/models",
    branch: "main",
    lastRunTime: mins(1),
    jobs: [
      { id: "job-main-models", name: "main", status: "RUNNING", startTime: mins(6), steps: makeSteps("RUNNING", "models-main") },
      { id: "job-validate", name: "validate-schema", status: "QUEUED", startTime: "", steps: [] },
      { id: "job-publish-models", name: "publish", status: "QUEUED", startTime: "", steps: [] },
    ],
    builds: [
      {
        id: "build-2210",
        jobId: "job-main-models",
        buildNumber: 2210,
        status: "RUNNING",
        commit: {
          sha: "1d9a3e6",
          message: "feat: add validation for templateTag schema",
          author: "petey",
          branch: "feature/template-tags",
          prNumber: 156,
        },
        startTime: mins(6),
        duration: undefined,
        steps: makeSteps("RUNNING", "models-main"),
      },
    ],
  },
];
