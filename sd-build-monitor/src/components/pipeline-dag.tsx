"use client";

import { motion } from "motion/react";
import type { Pipeline, Job, BuildStatus } from "@/lib/mock-data";
import { StatusIcon } from "./status-icon";
import {
  CheckCircle2,
  XCircle,
  Loader2,
  Clock,
  Play,
  ArrowRight,
} from "lucide-react";

const statusColors: Record<BuildStatus, { bg: string; border: string; text: string; glow: string }> = {
  RUNNING: {
    bg: "bg-blue-500/10",
    border: "border-blue-500/40",
    text: "text-blue-400",
    glow: "shadow-blue-500/20",
  },
  SUCCESS: {
    bg: "bg-emerald-500/10",
    border: "border-emerald-500/40",
    text: "text-emerald-400",
    glow: "shadow-emerald-500/20",
  },
  FAILURE: {
    bg: "bg-red-500/10",
    border: "border-red-500/40",
    text: "text-red-400",
    glow: "shadow-red-500/20",
  },
  QUEUED: {
    bg: "bg-zinc-800/50",
    border: "border-zinc-700/40",
    text: "text-zinc-500",
    glow: "",
  },
  ABORTED: {
    bg: "bg-yellow-500/10",
    border: "border-yellow-500/40",
    text: "text-yellow-400",
    glow: "",
  },
  COLLAPSED: {
    bg: "bg-zinc-800/50",
    border: "border-zinc-700/40",
    text: "text-zinc-600",
    glow: "",
  },
};

function formatDuration(seconds?: number): string {
  if (!seconds) return "";
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  if (m === 0) return `${s}s`;
  return `${m}m ${s}s`;
}

function getStepProgress(job: Job): { completed: number; total: number } {
  const steps = job.steps;
  if (!steps.length) return { completed: 0, total: 0 };
  const completed = steps.filter((s) => s.status === "SUCCESS").length;
  return { completed, total: steps.length };
}

interface PipelineDAGProps {
  pipeline: Pipeline;
  onJobClick?: (jobId: string) => void;
  selectedJobId?: string | null;
}

export function PipelineDAG({ pipeline, onJobClick, selectedJobId }: PipelineDAGProps) {
  const jobs = pipeline.jobs;

  return (
    <div className="w-full overflow-x-auto">
      <div className="flex items-center gap-0 min-w-fit py-2 px-1">
        {/* Start node */}
        <motion.div
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 400, damping: 20 }}
          className="flex items-center justify-center w-8 h-8 rounded-full bg-zinc-800 border border-zinc-700 shrink-0"
        >
          <Play size={12} className="text-zinc-400 ml-0.5" />
        </motion.div>

        {jobs.map((job, i) => {
          const colors = statusColors[job.status];
          const progress = getStepProgress(job);
          const isSelected = selectedJobId === job.id;
          const build = pipeline.builds.find((b) => b.jobId === job.id);
          const duration = build?.duration;

          return (
            <div key={job.id} className="flex items-center">
              {/* Connector line */}
              <motion.div
                className="relative h-0.5 w-10 shrink-0"
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{
                  delay: i * 0.12,
                  type: "spring",
                  stiffness: 200,
                  damping: 20,
                }}
                style={{ transformOrigin: "left" }}
              >
                {/* Base line */}
                <div className="absolute inset-0 bg-zinc-700/50" />
                {/* Animated fill for running */}
                {job.status === "RUNNING" && (
                  <motion.div
                    className="absolute inset-0 bg-gradient-to-r from-blue-500 to-cyan-400"
                    animate={{ opacity: [0.4, 1, 0.4] }}
                    transition={{ duration: 1.5, repeat: Infinity }}
                  />
                )}
                {/* Completed fill */}
                {job.status === "SUCCESS" && (
                  <div className="absolute inset-0 bg-emerald-500/60" />
                )}
                {job.status === "FAILURE" && (
                  <div className="absolute inset-0 bg-red-500/60" />
                )}
                {/* Arrow head */}
                <div
                  className={`absolute right-0 top-1/2 -translate-y-1/2 w-0 h-0
                    border-t-[4px] border-t-transparent
                    border-b-[4px] border-b-transparent
                    border-l-[6px] ${
                      job.status === "SUCCESS"
                        ? "border-l-emerald-500/60"
                        : job.status === "RUNNING"
                        ? "border-l-blue-500"
                        : job.status === "FAILURE"
                        ? "border-l-red-500/60"
                        : "border-l-zinc-700/50"
                    }`}
                />
              </motion.div>

              {/* Job node */}
              <motion.div
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{
                  delay: i * 0.12 + 0.06,
                  type: "spring",
                  stiffness: 350,
                  damping: 25,
                }}
                whileHover={{ scale: 1.05, y: -2 }}
                whileTap={{ scale: 0.97 }}
                onClick={(e) => {
                  e.stopPropagation();
                  onJobClick?.(job.id);
                }}
                className={`relative cursor-pointer rounded-xl border ${colors.border} ${colors.bg} shadow-lg ${colors.glow}
                  min-w-[140px] shrink-0 transition-all duration-200 ${
                    isSelected ? "ring-2 ring-offset-1 ring-offset-zinc-950 ring-blue-500/50" : ""
                  }`}
              >
                {/* Running pulse ring */}
                {job.status === "RUNNING" && (
                  <motion.div
                    className="absolute -inset-px rounded-xl border-2 border-blue-400/30"
                    animate={{ opacity: [0, 0.6, 0], scale: [1, 1.02, 1] }}
                    transition={{ duration: 2, repeat: Infinity }}
                  />
                )}

                <div className="p-3">
                  {/* Job header */}
                  <div className="flex items-center gap-2 mb-2">
                    <StatusIcon status={job.status} size={16} />
                    <span className={`font-mono text-xs font-semibold ${colors.text} truncate`}>
                      {job.name}
                    </span>
                  </div>

                  {/* Step progress bar */}
                  {progress.total > 0 && (
                    <div className="mb-2">
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="text-zinc-500">Steps</span>
                        <span className={`font-mono ${colors.text}`}>
                          {progress.completed}/{progress.total}
                        </span>
                      </div>
                      <div className="h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                        <motion.div
                          className={`h-full rounded-full ${
                            job.status === "FAILURE"
                              ? "bg-red-500"
                              : job.status === "SUCCESS"
                              ? "bg-emerald-500"
                              : "bg-blue-500"
                          }`}
                          initial={{ width: 0 }}
                          animate={{
                            width: `${(progress.completed / progress.total) * 100}%`,
                          }}
                          transition={{ type: "spring", stiffness: 200, damping: 20 }}
                        />
                      </div>
                    </div>
                  )}

                  {/* Duration */}
                  <div className="flex items-center gap-1 text-xs text-zinc-500">
                    <Clock size={10} />
                    {job.status === "RUNNING" ? (
                      <motion.span
                        animate={{ opacity: [1, 0.4] }}
                        transition={{ duration: 1, repeat: Infinity }}
                        className="text-blue-400 font-mono"
                      >
                        running...
                      </motion.span>
                    ) : duration ? (
                      <span className="font-mono">{formatDuration(duration)}</span>
                    ) : (
                      <span>waiting</span>
                    )}
                  </div>
                </div>
              </motion.div>
            </div>
          );
        })}

        {/* End node */}
        <motion.div
          className="relative h-0.5 w-10 shrink-0"
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ delay: jobs.length * 0.12, type: "spring", stiffness: 200, damping: 20 }}
          style={{ transformOrigin: "left" }}
        >
          <div className="absolute inset-0 bg-zinc-700/50" />
        </motion.div>
        <motion.div
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: jobs.length * 0.12 + 0.06, type: "spring", stiffness: 400, damping: 20 }}
          className={`flex items-center justify-center w-8 h-8 rounded-full shrink-0 ${
            pipeline.builds[0]?.status === "SUCCESS"
              ? "bg-emerald-500/20 border border-emerald-500/40"
              : pipeline.builds[0]?.status === "FAILURE"
              ? "bg-red-500/20 border border-red-500/40"
              : "bg-zinc-800 border border-zinc-700"
          }`}
        >
          {pipeline.builds[0]?.status === "SUCCESS" ? (
            <CheckCircle2 size={14} className="text-emerald-400" />
          ) : pipeline.builds[0]?.status === "FAILURE" ? (
            <XCircle size={14} className="text-red-400" />
          ) : (
            <div className="w-2 h-2 rounded-full bg-zinc-600" />
          )}
        </motion.div>
      </div>
    </div>
  );
}
