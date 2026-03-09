"use client";

import { motion, AnimatePresence } from "motion/react";
import type { SDPipeline, SDBuild } from "@/lib/sd-types";
import { useSDStore } from "@/lib/sd-store";
import { StatusBadge, StatusDot } from "@/components/status-icon";
import { WorkflowGraph } from "./workflow-graph";
import { SDStepViewer } from "./sd-step-viewer";
import { MetricsPanel } from "./metrics-panel";
import { YamlViewer } from "./yaml-viewer";
import { FullPipelineViewer } from "./full-pipeline-viewer";
import { mockScrewdriverYamls } from "@/lib/sd-mock-api";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  GitBranch,
  GitCommit,
  User,
  GripVertical,
  ChevronDown,
  Hash,
  RotateCcw,
  Square,
  Play,
  Trash2,
  Clock,
  ExternalLink,
  BarChart3,
  Tag,
  FileCode2,
  Workflow,
} from "lucide-react";
import { useState } from "react";

function formatTimeAgo(isoString: string): string {
  if (!isoString) return "—";
  const diff = Date.now() - new Date(isoString).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  return `${hrs}h ${mins % 60}m ago`;
}

function formatDuration(seconds?: number): string {
  if (!seconds) return "—";
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  if (m === 0) return `${s}s`;
  return `${m}m ${s}s`;
}

interface SDPipelineCardProps {
  pipeline: SDPipeline;
  builds: SDBuild[];
  index: number;
}

export function SDPipelineCard({ pipeline, builds, index }: SDPipelineCardProps) {
  const {
    selectedPipelineId,
    selectPipeline,
    selectedJobName,
    selectJob,
    restartBuild,
    stopBuild,
    triggerBuild,
    removePipeline,
    metrics,
  } = useSDStore();

  const [showMetrics, setShowMetrics] = useState(false);
  const [showYaml, setShowYaml] = useState(false);
  const [showFullPipeline, setShowFullPipeline] = useState(false);
  const isSelected = selectedPipelineId === pipeline.id;
  const latestBuild = builds[0];
  const overallStatus = latestBuild?.status ?? "QUEUED";

  // Version from meta
  const version = latestBuild?.meta?.["meta.version"] as string | undefined;

  const borderColor =
    overallStatus === "RUNNING" ? "border-blue-500/30" :
    overallStatus === "FAILURE" ? "border-red-500/30" :
    overallStatus === "SUCCESS" ? "border-emerald-500/30" :
    overallStatus === "ABORTED" ? "border-yellow-500/30" :
    "border-zinc-700/30";

  // Find the build matching the selected job
  const selectedNode = pipeline.workflowGraph.nodes.find(
    (n) => n.name === selectedJobName
  );
  const selectedBuild = selectedNode?.id
    ? builds.find((b) => b.jobId === selectedNode.id)
    : latestBuild;

  return (
    <motion.div
      layout
      layoutId={`pipeline-${pipeline.id}`}
      initial={{ opacity: 0, y: 30, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -20, scale: 0.97 }}
      transition={{
        type: "spring",
        stiffness: 350,
        damping: 30,
        delay: index * 0.06,
      }}
      whileHover={{ scale: 1.003 }}
      className="cursor-pointer"
      onClick={() => selectPipeline(isSelected ? null : pipeline.id)}
    >
      <Card className={`relative overflow-hidden bg-zinc-900/80 backdrop-blur-sm border ${borderColor} shadow-lg transition-all duration-300`}>
        {/* Top accent bar */}
        {overallStatus === "RUNNING" && (
          <motion.div
            className="absolute top-0 left-0 right-0 h-[2px]"
            style={{
              background: "linear-gradient(90deg, #3b82f6, #06b6d4, #3b82f6)",
              backgroundSize: "200% 100%",
            }}
            animate={{ backgroundPosition: ["0% 50%", "200% 50%"] }}
            transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
          />
        )}
        {overallStatus === "SUCCESS" && (
          <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-emerald-500 to-emerald-400" />
        )}
        {overallStatus === "FAILURE" && (
          <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-red-500 to-red-400" />
        )}

        <CardHeader className="pb-2 pt-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="cursor-grab active:cursor-grabbing text-zinc-600 hover:text-zinc-400 transition-colors">
                <GripVertical size={16} />
              </div>
              <StatusDot status={overallStatus} />
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold text-sm text-zinc-100 truncate">
                    {pipeline.name}
                  </h3>
                  {version && (
                    <span className="flex items-center gap-1 text-xs text-zinc-500 bg-zinc-800/50 px-1.5 py-0.5 rounded font-mono">
                      <Tag size={9} />
                      {version}
                    </span>
                  )}
                </div>
                <p className="text-xs text-zinc-500 mt-0.5">
                  {latestBuild ? formatTimeAgo(latestBuild.startTime) : "No builds"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {/* Action buttons */}
              <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => setShowFullPipeline(true)}
                  className="p-1.5 rounded-md bg-zinc-500/10 hover:bg-blue-500/20 text-zinc-500 hover:text-blue-400 transition-colors"
                  title="Full Pipeline"
                >
                  <Workflow size={12} />
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => setShowYaml(true)}
                  className="p-1.5 rounded-md bg-zinc-500/10 hover:bg-cyan-500/20 text-zinc-500 hover:text-cyan-400 transition-colors"
                  title="View screwdriver.yaml"
                >
                  <FileCode2 size={12} />
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => setShowMetrics(!showMetrics)}
                  className={`p-1.5 rounded-md transition-colors ${
                    showMetrics
                      ? "bg-blue-500/20 text-blue-400"
                      : "bg-zinc-500/10 hover:bg-zinc-500/20 text-zinc-500"
                  }`}
                  title="Toggle metrics"
                >
                  <BarChart3 size={12} />
                </motion.button>

                {overallStatus === "RUNNING" ? (
                  <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => stopBuild(pipeline.id)}
                    className="p-1.5 rounded-md bg-red-500/10 hover:bg-red-500/20 text-red-400 transition-colors"
                    title="Stop build"
                  >
                    <Square size={12} />
                  </motion.button>
                ) : (
                  <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => triggerBuild(pipeline.id)}
                    className="p-1.5 rounded-md bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 transition-colors"
                    title="Trigger build"
                  >
                    <Play size={12} />
                  </motion.button>
                )}
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => restartBuild(pipeline.id)}
                  className="p-1.5 rounded-md bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 transition-colors"
                  title="Restart"
                >
                  <RotateCcw size={12} />
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => removePipeline(pipeline.id)}
                  className="p-1.5 rounded-md bg-zinc-500/10 hover:bg-red-500/20 text-zinc-500 hover:text-red-400 transition-colors"
                  title="Remove"
                >
                  <Trash2 size={12} />
                </motion.button>
              </div>
              <StatusBadge status={overallStatus} />
              <motion.div
                animate={{ rotate: isSelected ? 180 : 0 }}
                transition={{ type: "spring", stiffness: 300, damping: 20 }}
              >
                <ChevronDown size={16} className="text-zinc-500" />
              </motion.div>
            </div>
          </div>
        </CardHeader>

        <CardContent className="pt-0 pb-4">
          {/* Commit info */}
          {latestBuild && (
            <div className="rounded-lg bg-black/30 border border-white/5 p-3 mb-3">
              <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
                <div className="flex items-center gap-1.5 text-zinc-400">
                  <GitCommit size={11} className="text-zinc-500 shrink-0" />
                  <span className="font-mono text-zinc-300">{latestBuild.commit.sha}</span>
                </div>
                <div className="flex items-center gap-1.5 text-zinc-400">
                  <GitBranch size={11} className="text-zinc-500 shrink-0" />
                  <span className="font-mono truncate">{pipeline.scmRepo.branch}</span>
                </div>
                <div className="flex items-center gap-1.5 text-zinc-400">
                  <User size={11} className="text-zinc-500 shrink-0" />
                  <span className="truncate">{latestBuild.commit.author.username}</span>
                </div>
                <div className="flex items-center gap-1.5 text-zinc-400">
                  <Clock size={11} className="text-zinc-500 shrink-0" />
                  <span className="font-mono">
                    {latestBuild.duration ? formatDuration(latestBuild.duration) : "In progress"}
                  </span>
                </div>
              </div>
              <p className="text-xs text-zinc-500 mt-2 truncate italic">
                &quot;{latestBuild.commit.message}&quot;
              </p>
              {latestBuild.statusMessage && (
                <p className="text-xs text-red-400/80 mt-1 truncate">
                  {latestBuild.statusMessage}
                </p>
              )}
            </div>
          )}

          {/* Workflow Graph */}
          <div className="rounded-lg bg-black/20 border border-white/5 p-2 mb-2" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-1 px-1">
              <span className="text-xs font-medium text-zinc-500 uppercase tracking-wider">
                Workflow
              </span>
              <span className="text-xs text-zinc-600 font-mono">
                Pipeline #{pipeline.id}
              </span>
            </div>
            <WorkflowGraph
              pipeline={pipeline}
              builds={builds}
              onNodeClick={(name) => {
                selectPipeline(pipeline.id);
                selectJob(selectedJobName === name ? null : name);
              }}
              selectedNode={selectedJobName}
            />
          </div>

          {/* Build info row */}
          {latestBuild && (
            <div className="flex items-center justify-between text-xs text-zinc-500 px-1">
              <span>Build #{latestBuild.number} · Event #{latestBuild.eventId}</span>
              {selectedJobName && (
                <span className="text-blue-400 font-mono">
                  Viewing: {selectedJobName}
                </span>
              )}
            </div>
          )}

          {/* Metrics panel */}
          <AnimatePresence>
            {showMetrics && metrics[pipeline.id] && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ type: "spring", stiffness: 250, damping: 25 }}
                className="overflow-hidden mt-3"
              >
                <MetricsPanel
                  metrics={metrics[pipeline.id]}
                  pipelineName={pipeline.name}
                />
              </motion.div>
            )}
          </AnimatePresence>

          {/* Expanded step view */}
          <AnimatePresence>
            {isSelected && selectedBuild && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ type: "spring", stiffness: 250, damping: 25 }}
                className="overflow-hidden"
              >
                <div className="mt-3 pt-3 border-t border-white/5" onClick={(e) => e.stopPropagation()}>
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="text-xs font-medium text-zinc-400 uppercase tracking-wider">
                      {selectedJobName ? `${selectedJobName} — Steps` : "Build Steps"}
                    </h4>
                    <span className="text-xs text-zinc-600 font-mono">
                      {selectedBuild.steps.filter((s) => s.endTime).length}/{selectedBuild.steps.length} complete
                    </span>
                  </div>
                  <SDStepViewer
                    steps={selectedBuild.steps}
                    buildId={selectedBuild.id}
                    buildStatus={selectedBuild.status}
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </CardContent>
      </Card>

      {/* Full Pipeline Viewer Modal */}
      <FullPipelineViewer
        pipeline={pipeline}
        builds={builds}
        isOpen={showFullPipeline}
        onClose={() => setShowFullPipeline(false)}
      />

      {/* YAML Viewer Modal */}
      <YamlViewer
        yaml={mockScrewdriverYamls[pipeline.id] ?? "# No screwdriver.yaml available"}
        pipelineName={pipeline.name}
        isOpen={showYaml}
        onClose={() => setShowYaml(false)}
      />
    </motion.div>
  );
}
