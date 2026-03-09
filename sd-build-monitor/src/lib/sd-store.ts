import { create } from "zustand";
import {
  mockSDPipelines,
  mockSDBuilds,
  getLogsForStep,
  getMockMetrics,
  type BuildMetric,
} from "./sd-mock-api";
import type {
  SDPipeline,
  SDBuild,
  SDBuildStatus,
  SDLogLine,
  SDWorkflowNode,
  AuthUser,
} from "./sd-types";

type ViewFilter = "all" | "running" | "failed" | "success";
type ViewMode = "cards" | "compact";

export interface Notification {
  id: string;
  type: "success" | "error" | "info" | "warning";
  title: string;
  message: string;
  timestamp: string;
  pipelineId?: number;
  autoDismiss?: boolean;
}

export interface ActionLogEntry {
  id: string;
  timestamp: string;
  action: "restart" | "stop" | "trigger" | "add" | "remove";
  pipelineName: string;
  message: string;
}

interface SDDashboardState {
  // Data
  pipelines: SDPipeline[];
  builds: Record<number, SDBuild[]>;
  pipelineOrder: number[];
  metrics: Record<number, BuildMetric[]>;

  // View state
  filter: ViewFilter;
  viewMode: ViewMode;
  searchQuery: string;
  selectedPipelineId: number | null;
  selectedJobName: string | null;
  expandedSteps: Set<string>;
  expandedLogs: Map<string, SDLogLine[]>;
  isSimulating: boolean;

  // Notifications & logs
  notifications: Notification[];
  actionLog: ActionLogEntry[];

  // Auth (placeholder for Athenz integration)
  user: AuthUser | null;

  // Actions
  setFilter: (filter: ViewFilter) => void;
  setViewMode: (mode: ViewMode) => void;
  setSearchQuery: (query: string) => void;
  selectPipeline: (id: number | null) => void;
  selectJob: (name: string | null) => void;
  toggleStep: (stepKey: string) => void;
  loadStepLogs: (stepKey: string, stepName: string, buildStatus: SDBuildStatus) => void;
  reorderPipelines: (fromIndex: number, toIndex: number) => void;
  setSimulating: (v: boolean) => void;

  // Build actions
  restartBuild: (pipelineId: number) => void;
  stopBuild: (pipelineId: number) => void;
  triggerBuild: (pipelineId: number) => void;

  // Pipeline management
  addPipeline: (pipeline: SDPipeline) => void;
  removePipeline: (id: number) => void;

  // Notifications
  addNotification: (n: Omit<Notification, "id" | "timestamp">) => void;
  dismissNotification: (id: string) => void;

  // Simulation
  tick: () => void;
}

export const useSDStore = create<SDDashboardState>((set, get) => ({
  pipelines: mockSDPipelines,
  builds: mockSDBuilds,
  pipelineOrder: mockSDPipelines.map((p) => p.id),
  metrics: Object.fromEntries(mockSDPipelines.map((p) => [p.id, getMockMetrics(p.id)])),

  filter: "all",
  viewMode: "cards",
  searchQuery: "",
  selectedPipelineId: null,
  selectedJobName: null,
  expandedSteps: new Set<string>(),
  expandedLogs: new Map<string, SDLogLine[]>(),
  isSimulating: true,

  notifications: [],
  actionLog: [],

  user: {
    username: "developer",
    displayName: "Developer",
    scmContext: "github:github.com",
    role: "operator",
  },

  setFilter: (filter) => set({ filter }),
  setViewMode: (mode) => set({ viewMode: mode }),
  setSearchQuery: (query) => set({ searchQuery: query }),
  selectPipeline: (id) => set({ selectedPipelineId: id, selectedJobName: null }),
  selectJob: (name) => set({ selectedJobName: name }),

  toggleStep: (stepKey) =>
    set((state) => {
      const next = new Set(state.expandedSteps);
      if (next.has(stepKey)) next.delete(stepKey);
      else next.add(stepKey);
      return { expandedSteps: next };
    }),

  loadStepLogs: (stepKey, stepName, buildStatus) =>
    set((state) => {
      const logs = getLogsForStep(stepName, buildStatus);
      const next = new Map(state.expandedLogs);
      next.set(stepKey, logs);
      return { expandedLogs: next };
    }),

  reorderPipelines: (fromIndex, toIndex) =>
    set((state) => {
      const order = [...state.pipelineOrder];
      const [moved] = order.splice(fromIndex, 1);
      order.splice(toIndex, 0, moved);
      return { pipelineOrder: order };
    }),

  setSimulating: (v) => set({ isSimulating: v }),

  restartBuild: (pipelineId) => {
    set((state) => {
      const builds = { ...state.builds };
      const pBuilds = builds[pipelineId];
      if (!pBuilds?.[0]) return state;

      const build = JSON.parse(JSON.stringify(pBuilds[0])) as SDBuild;
      build.status = "RUNNING";
      build.endTime = undefined;
      build.duration = undefined;
      build.startTime = new Date().toISOString();
      build.number += 1;
      build.steps.forEach((s) => {
        s.startTime = undefined;
        s.endTime = undefined;
        s.code = undefined;
      });
      build.steps[0].startTime = new Date().toISOString();
      builds[pipelineId] = [build];

      const pName = state.pipelines.find((p) => p.id === pipelineId)?.name ?? String(pipelineId);
      const entry: ActionLogEntry = {
        id: `log-${Date.now()}`,
        timestamp: new Date().toISOString(),
        action: "restart",
        pipelineName: pName,
        message: `Restarted build for ${pName}`,
      };

      return {
        builds,
        actionLog: [entry, ...state.actionLog].slice(0, 50),
        notifications: [
          {
            id: `notif-${Date.now()}`,
            type: "info" as const,
            title: "Build Restarted",
            message: `${pName} build #${build.number} started`,
            timestamp: new Date().toISOString(),
            pipelineId,
            autoDismiss: true,
          },
          ...state.notifications,
        ].slice(0, 20),
      };
    });
  },

  stopBuild: (pipelineId) => {
    set((state) => {
      const builds = { ...state.builds };
      const pBuilds = builds[pipelineId];
      if (!pBuilds?.[0] || pBuilds[0].status !== "RUNNING") return state;

      const build = JSON.parse(JSON.stringify(pBuilds[0])) as SDBuild;
      build.status = "ABORTED";
      build.endTime = new Date().toISOString();
      builds[pipelineId] = [build];

      const pName = state.pipelines.find((p) => p.id === pipelineId)?.name ?? String(pipelineId);
      const entry: ActionLogEntry = {
        id: `log-${Date.now()}`,
        timestamp: new Date().toISOString(),
        action: "stop",
        pipelineName: pName,
        message: `Stopped build for ${pName}`,
      };

      return {
        builds,
        actionLog: [entry, ...state.actionLog].slice(0, 50),
        notifications: [
          {
            id: `notif-${Date.now()}`,
            type: "warning" as const,
            title: "Build Stopped",
            message: `${pName} build aborted`,
            timestamp: new Date().toISOString(),
            pipelineId,
            autoDismiss: true,
          },
          ...state.notifications,
        ].slice(0, 20),
      };
    });
  },

  triggerBuild: (pipelineId) => {
    get().restartBuild(pipelineId);
  },

  addPipeline: (pipeline) =>
    set((state) => {
      const entry: ActionLogEntry = {
        id: `log-${Date.now()}`,
        timestamp: new Date().toISOString(),
        action: "add",
        pipelineName: pipeline.name,
        message: `Added pipeline ${pipeline.name}`,
      };
      return {
        pipelines: [...state.pipelines, pipeline],
        pipelineOrder: [...state.pipelineOrder, pipeline.id],
        builds: { ...state.builds, [pipeline.id]: [] },
        metrics: { ...state.metrics, [pipeline.id]: [] },
        actionLog: [entry, ...state.actionLog].slice(0, 50),
      };
    }),

  removePipeline: (id) =>
    set((state) => {
      const pipeline = state.pipelines.find((p) => p.id === id);
      const entry: ActionLogEntry = {
        id: `log-${Date.now()}`,
        timestamp: new Date().toISOString(),
        action: "remove",
        pipelineName: pipeline?.name ?? String(id),
        message: `Removed pipeline ${pipeline?.name ?? id}`,
      };
      return {
        pipelines: state.pipelines.filter((p) => p.id !== id),
        pipelineOrder: state.pipelineOrder.filter((pid) => pid !== id),
        selectedPipelineId: state.selectedPipelineId === id ? null : state.selectedPipelineId,
        actionLog: [entry, ...state.actionLog].slice(0, 50),
      };
    }),

  addNotification: (n) =>
    set((state) => ({
      notifications: [
        { ...n, id: `notif-${Date.now()}`, timestamp: new Date().toISOString() },
        ...state.notifications,
      ].slice(0, 20),
    })),

  dismissNotification: (id) =>
    set((state) => ({
      notifications: state.notifications.filter((n) => n.id !== id),
    })),

  // Simulation tick — advance running builds through steps
  tick: () =>
    set((state) => {
      if (!state.isSimulating) return state;

      const builds = { ...state.builds };
      const newNotifications: Notification[] = [];

      for (const pipelineId of state.pipelineOrder) {
        const pBuilds = builds[pipelineId];
        if (!pBuilds?.[0]) continue;

        const build = JSON.parse(JSON.stringify(pBuilds[0])) as SDBuild;
        if (build.status !== "RUNNING") continue;

        // Find currently active step (has startTime but no endTime)
        const activeStepIdx = build.steps.findIndex(
          (s) => s.startTime && !s.endTime
        );

        if (activeStepIdx >= 0) {
          const step = build.steps[activeStepIdx];
          const elapsed = Date.now() - new Date(step.startTime!).getTime();

          // Each step takes 4-8 seconds in simulation
          const stepDuration = 4000 + Math.random() * 4000;
          if (elapsed > stepDuration) {
            // Complete this step
            step.endTime = new Date().toISOString();
            step.code = 0;

            // Start next step if available
            const nextStep = build.steps[activeStepIdx + 1];
            if (nextStep) {
              nextStep.startTime = new Date().toISOString();
            } else {
              // All steps done
              build.status = "SUCCESS";
              build.endTime = new Date().toISOString();
              build.duration = Math.floor(
                (Date.now() - new Date(build.startTime).getTime()) / 1000
              );

              const pName =
                state.pipelines.find((p) => p.id === pipelineId)?.name ??
                String(pipelineId);
              newNotifications.push({
                id: `notif-${Date.now()}-${pipelineId}`,
                type: "success",
                title: "Build Passed",
                message: `${pName} #${build.number} completed in ${build.duration}s`,
                timestamp: new Date().toISOString(),
                pipelineId,
                autoDismiss: true,
              });
            }
          }
        } else {
          // No active step — start the first one
          if (build.steps[0] && !build.steps[0].startTime) {
            build.steps[0].startTime = new Date().toISOString();
          }
        }

        builds[pipelineId] = [build];
      }

      return {
        builds,
        notifications: [...newNotifications, ...state.notifications].slice(0, 20),
      };
    }),
}));

// ── Selectors ────────────────────────────────────────────────────

export function getFilteredPipelines(
  pipelines: SDPipeline[],
  builds: Record<number, SDBuild[]>,
  filter: ViewFilter,
  searchQuery: string
): SDPipeline[] {
  let filtered = pipelines;

  // Search filter
  if (searchQuery.trim()) {
    const q = searchQuery.toLowerCase();
    filtered = filtered.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.scmRepo.url.toLowerCase().includes(q) ||
        builds[p.id]?.[0]?.commit.sha.includes(q) ||
        builds[p.id]?.[0]?.commit.author.username.toLowerCase().includes(q)
    );
  }

  // Status filter
  if (filter === "all") return filtered;
  return filtered.filter((p) => {
    const pBuilds = builds[p.id] ?? [];
    const statuses = pBuilds.map((b) => b.status);
    switch (filter) {
      case "running":
        return statuses.some((s) => s === "RUNNING");
      case "failed":
        return statuses.some((s) => s === "FAILURE");
      case "success":
        return statuses.length > 0 && statuses.every((s) => s === "SUCCESS");
    }
  });
}

export function getNodeStatus(
  pipeline: SDPipeline,
  builds: SDBuild[],
  nodeName: string
): SDBuildStatus | undefined {
  // Find the job ID from the workflow graph
  const node = pipeline.workflowGraph.nodes.find((n) => n.name === nodeName);
  if (!node?.id) return undefined;

  // Find the build for that job
  const build = builds.find((b) => b.jobId === node.id);
  return build?.status;
}
