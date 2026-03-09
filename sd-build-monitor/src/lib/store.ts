import { create } from "zustand";
import { mockPipelines, type Pipeline, type BuildStatus, type BuildStep } from "./mock-data";
import { tickPipeline } from "./simulation";

type ViewFilter = "all" | "running" | "failed" | "success";

interface DashboardState {
  pipelines: Pipeline[];
  pipelineOrder: string[];
  filter: ViewFilter;
  selectedPipelineId: string | null;
  selectedJobId: string | null;
  expandedSteps: Set<string>;
  isSimulating: boolean;
  actionLog: ActionLogEntry[];

  // View actions
  setFilter: (filter: ViewFilter) => void;
  selectPipeline: (id: string | null) => void;
  selectJob: (id: string | null) => void;
  toggleStep: (stepId: string) => void;
  reorderPipelines: (fromIndex: number, toIndex: number) => void;

  // Simulation
  tick: () => void;
  setSimulating: (v: boolean) => void;

  // Pipeline management
  addPipeline: (pipeline: Pipeline) => void;
  removePipeline: (id: string) => void;

  // Build actions
  restartBuild: (pipelineId: string) => void;
  stopBuild: (pipelineId: string) => void;
  triggerBuild: (pipelineId: string) => void;
  logAction: (entry: ActionLogEntry) => void;
}

export interface ActionLogEntry {
  id: string;
  timestamp: string;
  action: "restart" | "stop" | "trigger" | "add" | "remove";
  pipelineName: string;
  message: string;
}

export const useDashboardStore = create<DashboardState>((set, get) => ({
  pipelines: mockPipelines,
  pipelineOrder: mockPipelines.map((p) => p.id),
  filter: "all",
  selectedPipelineId: null,
  selectedJobId: null,
  expandedSteps: new Set<string>(),
  isSimulating: true,
  actionLog: [],

  setFilter: (filter) => set({ filter }),
  selectPipeline: (id) => set({ selectedPipelineId: id, selectedJobId: null }),
  selectJob: (id) => set({ selectedJobId: id }),
  toggleStep: (stepId) =>
    set((state) => {
      const next = new Set(state.expandedSteps);
      if (next.has(stepId)) next.delete(stepId);
      else next.add(stepId);
      return { expandedSteps: next };
    }),
  reorderPipelines: (fromIndex, toIndex) =>
    set((state) => {
      const order = [...state.pipelineOrder];
      const [moved] = order.splice(fromIndex, 1);
      order.splice(toIndex, 0, moved);
      return { pipelineOrder: order };
    }),

  // Real-time tick: advance all running pipelines
  tick: () =>
    set((state) => {
      if (!state.isSimulating) return state;
      const updated = state.pipelines.map((p) => tickPipeline(p));
      return { pipelines: updated };
    }),

  setSimulating: (v) => set({ isSimulating: v }),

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
        pipelineName: pipeline?.name ?? id,
        message: `Removed pipeline ${pipeline?.name ?? id}`,
      };
      return {
        pipelines: state.pipelines.filter((p) => p.id !== id),
        pipelineOrder: state.pipelineOrder.filter((pid) => pid !== id),
        selectedPipelineId: state.selectedPipelineId === id ? null : state.selectedPipelineId,
        actionLog: [entry, ...state.actionLog].slice(0, 50),
      };
    }),

  restartBuild: (pipelineId) =>
    set((state) => {
      const pipelines = state.pipelines.map((p) => {
        if (p.id !== pipelineId) return p;
        const updated = JSON.parse(JSON.stringify(p)) as Pipeline;
        const build = updated.builds[0];
        if (!build) return p;

        // Reset all steps to queued, start first one
        build.status = "RUNNING";
        build.endTime = undefined;
        build.duration = undefined;
        build.startTime = new Date().toISOString();
        build.buildNumber += 1;
        build.steps.forEach((s) => {
          s.status = "QUEUED";
          s.startTime = "";
          s.endTime = undefined;
          s.duration = undefined;
          s.logLines = [];
        });
        build.steps[0].status = "RUNNING";
        build.steps[0].startTime = new Date().toISOString();

        // Reset job statuses
        updated.jobs.forEach((j, i) => {
          if (i === 0) {
            j.status = "RUNNING";
            j.startTime = new Date().toISOString();
            j.endTime = undefined;
          } else {
            j.status = "QUEUED";
            j.startTime = "";
            j.endTime = undefined;
          }
        });

        return updated;
      });

      const pName = state.pipelines.find((p) => p.id === pipelineId)?.name ?? pipelineId;
      const entry: ActionLogEntry = {
        id: `log-${Date.now()}`,
        timestamp: new Date().toISOString(),
        action: "restart",
        pipelineName: pName,
        message: `Restarted build for ${pName}`,
      };
      return {
        pipelines,
        actionLog: [entry, ...state.actionLog].slice(0, 50),
      };
    }),

  stopBuild: (pipelineId) =>
    set((state) => {
      const pipelines = state.pipelines.map((p) => {
        if (p.id !== pipelineId) return p;
        const updated = JSON.parse(JSON.stringify(p)) as Pipeline;
        const build = updated.builds[0];
        if (!build || build.status !== "RUNNING") return p;

        build.status = "ABORTED";
        build.endTime = new Date().toISOString();
        build.steps.forEach((s) => {
          if (s.status === "RUNNING") {
            s.status = "ABORTED";
            s.endTime = new Date().toISOString();
          }
          if (s.status === "QUEUED") {
            s.status = "ABORTED";
          }
        });
        updated.jobs.forEach((j) => {
          if (j.status === "RUNNING") {
            j.status = "ABORTED";
            j.endTime = new Date().toISOString();
          }
          if (j.status === "QUEUED") j.status = "ABORTED";
        });

        return updated;
      });

      const pName = state.pipelines.find((p) => p.id === pipelineId)?.name ?? pipelineId;
      const stopEntry: ActionLogEntry = {
        id: `log-${Date.now()}`,
        timestamp: new Date().toISOString(),
        action: "stop",
        pipelineName: pName,
        message: `Stopped build for ${pName}`,
      };
      return {
        pipelines,
        actionLog: [stopEntry, ...state.actionLog].slice(0, 50),
      };
    }),

  triggerBuild: (pipelineId) => {
    // Same as restart for simulation purposes
    get().restartBuild(pipelineId);
    set((state) => {
      const pName = state.pipelines.find((p) => p.id === pipelineId)?.name ?? pipelineId;
      const triggerEntry: ActionLogEntry = {
        id: `log-${Date.now()}-trigger`,
        timestamp: new Date().toISOString(),
        action: "trigger",
        pipelineName: pName,
        message: `Triggered new build for ${pName}`,
      };
      return {
        actionLog: [
          triggerEntry,
          ...state.actionLog.filter(
            (l) => !(l.action === "restart" && l.pipelineName === pName)
          ),
        ].slice(0, 50),
      };
    });
  },

  logAction: (entry) =>
    set((state) => ({
      actionLog: [entry, ...state.actionLog].slice(0, 50),
    })),
}));

export function getFilteredPipelines(pipelines: Pipeline[], filter: ViewFilter): Pipeline[] {
  if (filter === "all") return pipelines;
  return pipelines.filter((p) => {
    const statuses: BuildStatus[] = p.builds.map((b) => b.status);
    switch (filter) {
      case "running":
        return statuses.some((s) => s === "RUNNING");
      case "failed":
        return statuses.some((s) => s === "FAILURE");
      case "success":
        return statuses.every((s) => s === "SUCCESS");
    }
  });
}
