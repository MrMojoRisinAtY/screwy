import type { Pipeline, BuildStep, BuildStatus } from "./mock-data";

const LOG_TEMPLATES: Record<string, string[]> = {
  "sd-setup-launcher": [
    "Initializing build environment...",
    "Pulling docker image: node:18-alpine",
    "Layer 1/5: sha256:abc123 already exists",
    "Layer 2/5: sha256:def456 pulling...",
    "Layer 3/5: sha256:ghi789 pulling...",
    "Layer 4/5: sha256:jkl012 extracting...",
    "Layer 5/5: sha256:mno345 complete",
    "Image pulled successfully",
    "Starting container...",
    "Container started: sd-" + Math.random().toString(36).slice(2, 7),
    "Workspace mounted at /sd/workspace",
    "Environment ready",
  ],
  install: [
    "npm ci --production=false",
    "npm warn deprecated inflight@1.0.6",
    "npm warn deprecated glob@7.2.3",
    "added 1247 packages in 95s",
    "182 packages are looking for funding",
    "run `npm fund` for details",
  ],
  lint: [
    "Running ESLint...",
    "Checking src/components/*.tsx",
    "Checking src/lib/*.ts",
    "Checking src/app/**/*.tsx",
    "✓ 234 files checked",
    "No warnings or errors found",
  ],
  test: [
    "PASS src/lib/utils.test.ts (2.3s)",
    "PASS src/components/Button.test.tsx (1.1s)",
    "PASS src/hooks/useAuth.test.ts (0.8s)",
    "PASS src/api/routes.test.ts (3.2s)",
    "PASS src/services/pipeline.test.ts (1.5s)",
    "",
    "Test Suites: 42 passed, 42 total",
    "Tests:       248 passed, 248 total",
    "Snapshots:   12 passed, 12 total",
    "Time:        8.432 s",
    "Coverage:    87.3% statements",
  ],
  build: [
    "Creating optimized production build...",
    "Compiling TypeScript...",
    "Building routes...",
    "  ○ / (static)",
    "  ○ /dashboard (dynamic)",
    "  ○ /api/pipelines (api)",
    "  λ /api/builds (api)",
    "Generating static pages (4/4)",
    "Build completed successfully",
    "Output: .next/",
  ],
  publish: [
    "Authenticating with npm registry...",
    "npm notice Publishing to https://registry.npmjs.org",
    "npm notice package size: 245.2 kB",
    "npm notice total files: 87",
    "Published @company/service@2.4.1",
    "✓ Package published successfully",
  ],
};

function getLogsForStep(stepName: string): string[] {
  return LOG_TEMPLATES[stepName] ?? [
    `Running ${stepName}...`,
    `Step ${stepName} in progress...`,
    `${stepName} completed`,
  ];
}

export function tickPipeline(pipeline: Pipeline): Pipeline {
  const updatedPipeline = JSON.parse(JSON.stringify(pipeline)) as Pipeline;
  const build = updatedPipeline.builds[0];
  if (!build) return updatedPipeline;

  // Already finished
  if (build.status === "SUCCESS" || build.status === "FAILURE" || build.status === "ABORTED") {
    return updatedPipeline;
  }

  const now = new Date().toISOString();

  // Find the currently running step
  const runningStepIdx = build.steps.findIndex((s) => s.status === "RUNNING");

  if (runningStepIdx >= 0) {
    const step = build.steps[runningStepIdx];
    const allLogs = getLogsForStep(step.name);
    const currentLogCount = step.logLines?.length ?? 0;

    // Stream 1-2 log lines per tick
    if (currentLogCount < allLogs.length) {
      const linesToAdd = Math.min(2, allLogs.length - currentLogCount);
      step.logLines = allLogs.slice(0, currentLogCount + linesToAdd);
      step.duration = (step.duration ?? 0) + 2;
    } else {
      // Step complete — mark SUCCESS and advance
      step.status = "SUCCESS";
      step.endTime = now;
      step.logLines = allLogs;

      // Find next queued step
      const nextIdx = build.steps.findIndex((s) => s.status === "QUEUED");
      if (nextIdx >= 0) {
        build.steps[nextIdx].status = "RUNNING";
        build.steps[nextIdx].startTime = now;
        build.steps[nextIdx].logLines = [];
        build.steps[nextIdx].duration = 0;
      } else {
        // All steps done — build complete
        build.status = "SUCCESS";
        build.endTime = now;
        build.duration = build.steps.reduce((acc, s) => acc + (s.duration ?? 0), 0);
      }
    }
  } else {
    // No running step — kick off first queued
    const queuedIdx = build.steps.findIndex((s) => s.status === "QUEUED");
    if (queuedIdx >= 0) {
      build.steps[queuedIdx].status = "RUNNING";
      build.steps[queuedIdx].startTime = now;
      build.steps[queuedIdx].logLines = [];
      build.steps[queuedIdx].duration = 0;
    }
  }

  // Sync job statuses from build steps
  const job = updatedPipeline.jobs.find((j) => j.id === build.jobId);
  if (job) {
    if (build.status === "SUCCESS") {
      job.status = "SUCCESS";
      job.endTime = now;

      // Trigger next job in pipeline
      const jobIdx = updatedPipeline.jobs.indexOf(job);
      const nextJob = updatedPipeline.jobs[jobIdx + 1];
      if (nextJob && nextJob.status === "QUEUED") {
        nextJob.status = "RUNNING";
        nextJob.startTime = now;
        // Create a new build for the next job
        const newBuild = {
          id: `build-${Date.now()}`,
          jobId: nextJob.id,
          buildNumber: build.buildNumber,
          status: "RUNNING" as BuildStatus,
          commit: { ...build.commit },
          startTime: now,
          steps: createFreshSteps(nextJob.name),
        };
        // The first step should be running
        newBuild.steps[0].status = "RUNNING";
        newBuild.steps[0].startTime = now;
        newBuild.steps[0].logLines = [];
        newBuild.steps[0].duration = 0;
        updatedPipeline.builds.unshift(newBuild);
      }
    }
  }

  updatedPipeline.lastRunTime = now;
  return updatedPipeline;
}

function createFreshSteps(jobName: string): BuildStep[] {
  const stepNames = ["sd-setup-launcher", "install", "lint", "test", "build", "publish"];
  return stepNames.map((name) => ({
    id: `${jobName}-${name}-${Date.now()}`,
    name,
    status: "QUEUED" as BuildStatus,
    startTime: "",
    command: getCommandForStep(name),
    logLines: [],
  }));
}

function getCommandForStep(name: string): string {
  const commands: Record<string, string> = {
    "sd-setup-launcher": "sd-setup-launcher --type=launcher",
    install: "npm ci --production=false",
    lint: "npm run lint",
    test: "npm test -- --coverage",
    build: "npm run build",
    publish: "npm publish --tag latest",
  };
  return commands[name] ?? name;
}
