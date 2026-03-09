"use client";

import { motion, AnimatePresence } from "motion/react";
import type { Pipeline } from "@/lib/mock-data";
import { StatusBadge, StatusDot } from "./status-icon";
import { StepViewer } from "./step-viewer";
import { PipelineDAG } from "./pipeline-dag";
import { useDashboardStore } from "@/lib/store";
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
} from "lucide-react";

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

export function PipelineCard({ pipeline, index }: { pipeline: Pipeline; index: number }) {
  const {
    selectedPipelineId,
    selectPipeline,
    selectedJobId,
    selectJob,
    restartBuild,
    stopBuild,
    triggerBuild,
    removePipeline,
  } = useDashboardStore();
  const isSelected = selectedPipelineId === pipeline.id;
  const latestBuild = pipeline.builds[0];
  const overallStatus = latestBuild?.status ?? "QUEUED";

  const borderColor =
    overallStatus === "RUNNING"
      ? "border-blue-500/30"
      : overallStatus === "FAILURE"
      ? "border-red-500/30"
      : overallStatus === "SUCCESS"
      ? "border-emerald-500/30"
      : overallStatus === "ABORTED"
      ? "border-yellow-500/30"
      : "border-zinc-700/30";

  const glowColor =
    overallStatus === "RUNNING"
      ? "shadow-blue-500/5"
      : overallStatus === "FAILURE"
      ? "shadow-red-500/5"
      : overallStatus === "SUCCESS"
      ? "shadow-emerald-500/5"
      : "";

  // Find the build for the selected job
  const selectedJobBuild =
    selectedJobId
      ? pipeline.builds.find((b) => b.jobId === selectedJobId)
      : latestBuild;

  return (
    <motion.div
      layout
      layoutId={pipeline.id}
      initial={{ opacity: 0, y: 30, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -20, scale: 0.95 }}
      transition={{
        type: "spring",
        stiffness: 350,
        damping: 30,
        delay: index * 0.08,
      }}
      whileHover={{ scale: 1.005 }}
      className="cursor-pointer"
      onClick={() => selectPipeline(isSelected ? null : pipeline.id)}
    >
      <Card
        className={`relative overflow-hidden bg-zinc-900/80 backdrop-blur-sm border ${borderColor} shadow-lg ${glowColor} transition-all duration-300`}
      >
        {/* Animated top accent bar */}
        {overallStatus === "RUNNING" && (
          <motion.div
            className="absolute top-0 left-0 h-0.5 bg-gradient-to-r from-blue-500 via-cyan-400 to-blue-500"
            animate={{ backgroundPosition: ["0% 50%", "200% 50%"] }}
            transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
            style={{ width: "100%", backgroundSize: "200% auto" }}
          />
        )}
        {overallStatus === "SUCCESS" && (
          <div className="absolute top-0 left-0 h-0.5 w-full bg-gradient-to-r from-emerald-500 to-emerald-400" />
        )}
        {overallStatus === "FAILURE" && (
          <div className="absolute top-0 left-0 h-0.5 w-full bg-gradient-to-r from-red-500 to-red-400" />
        )}
        {overallStatus === "ABORTED" && (
          <div className="absolute top-0 left-0 h-0.5 w-full bg-gradient-to-r from-yellow-500 to-yellow-400" />
        )}

        <CardHeader className="pb-3 pt-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="cursor-grab active:cursor-grabbing text-zinc-600 hover:text-zinc-400 transition-colors">
                <GripVertical size={16} />
              </div>
              <StatusDot status={overallStatus} />
              <div className="min-w-0">
                <h3 className="font-semibold text-sm text-zinc-100 truncate">
                  {pipeline.name}
                </h3>
                <p className="text-xs text-zinc-500 mt-0.5">
                  {formatTimeAgo(pipeline.lastRunTime)}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {/* Action buttons */}
              <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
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
                  title="Restart build"
                >
                  <RotateCcw size={12} />
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => removePipeline(pipeline.id)}
                  className="p-1.5 rounded-md bg-zinc-500/10 hover:bg-red-500/20 text-zinc-500 hover:text-red-400 transition-colors"
                  title="Remove from dashboard"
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
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="flex items-center gap-1.5 text-zinc-400">
                  <GitCommit size={12} className="text-zinc-500 shrink-0" />
                  <span className="font-mono text-zinc-300 truncate">{latestBuild.commit.sha}</span>
                </div>
                <div className="flex items-center gap-1.5 text-zinc-400">
                  <GitBranch size={12} className="text-zinc-500 shrink-0" />
                  <span className="font-mono truncate">{latestBuild.commit.branch}</span>
                </div>
                <div className="flex items-center gap-1.5 text-zinc-400">
                  <User size={12} className="text-zinc-500 shrink-0" />
                  <span className="truncate">{latestBuild.commit.author}</span>
                </div>
                {latestBuild.commit.prNumber && (
                  <div className="flex items-center gap-1.5 text-zinc-400">
                    <Hash size={12} className="text-zinc-500 shrink-0" />
                    <span>PR #{latestBuild.commit.prNumber}</span>
                  </div>
                )}
              </div>
              <p className="text-xs text-zinc-400 mt-2 truncate italic">
                {latestBuild.commit.message}
              </p>
            </div>
          )}

          {/* Visual Pipeline DAG */}
          <div className="mb-3 rounded-lg bg-black/20 border border-white/5 p-2" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-2 px-1">
              <span className="text-xs font-medium text-zinc-500 uppercase tracking-wider">
                Pipeline Flow
              </span>
              {latestBuild && (
                <div className="flex items-center gap-1 text-xs text-zinc-500">
                  <Clock size={10} />
                  <span className="font-mono">
                    {latestBuild.duration ? formatDuration(latestBuild.duration) : "In progress..."}
                  </span>
                </div>
              )}
            </div>
            <PipelineDAG
              pipeline={pipeline}
              onJobClick={(jobId) => {
                selectPipeline(pipeline.id);
                selectJob(selectedJobId === jobId ? null : jobId);
              }}
              selectedJobId={selectedJobId}
            />
          </div>

          {/* Build number */}
          {latestBuild && (
            <div className="flex items-center justify-between text-xs text-zinc-500 mb-1">
              <span>Build #{latestBuild.buildNumber}</span>
              {selectedJobId && (
                <span className="text-blue-400 font-mono text-xs">
                  Viewing: {pipeline.jobs.find((j) => j.id === selectedJobId)?.name}
                </span>
              )}
            </div>
          )}

          {/* Expanded step view — shows when pipeline is selected */}
          <AnimatePresence>
            {isSelected && selectedJobBuild && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ type: "spring", stiffness: 250, damping: 25 }}
                className="overflow-hidden"
              >
                <div className="mt-3 pt-3 border-t border-white/5" onClick={(e) => e.stopPropagation()}>
                  <h4 className="text-xs font-medium text-zinc-400 mb-2 uppercase tracking-wider">
                    {selectedJobId
                      ? `${pipeline.jobs.find((j) => j.id === selectedJobId)?.name} — Build Steps`
                      : "Build Steps"}
                  </h4>
                  <StepViewer steps={selectedJobBuild.steps} />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </CardContent>
      </Card>
    </motion.div>
  );
}
