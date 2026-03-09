"use client";

import { motion, AnimatePresence } from "motion/react";
import type { SDPipeline, SDBuild, SDBuildStatus } from "@/lib/sd-types";
import {
  X,
  Workflow,
  CheckCircle2,
  XCircle,
  Loader2,
  Clock,
  Play,
  GitMerge,
  Ban,
  Lock,
  Snowflake,
  Tag,
  GitBranch,
  GitCommit,
  User,
} from "lucide-react";

const STATUS_STYLES: Record<
  string,
  { bg: string; border: string; text: string; glow: string; bar: string }
> = {
  RUNNING: { bg: "bg-blue-500/15", border: "border-blue-500/50", text: "text-blue-400", glow: "shadow-blue-500/20 shadow-lg", bar: "bg-blue-500" },
  SUCCESS: { bg: "bg-emerald-500/15", border: "border-emerald-500/50", text: "text-emerald-400", glow: "shadow-emerald-500/10 shadow-lg", bar: "bg-emerald-500" },
  FAILURE: { bg: "bg-red-500/15", border: "border-red-500/50", text: "text-red-400", glow: "shadow-red-500/20 shadow-lg", bar: "bg-red-500" },
  ABORTED: { bg: "bg-yellow-500/15", border: "border-yellow-500/50", text: "text-yellow-400", glow: "", bar: "bg-yellow-500" },
  QUEUED: { bg: "bg-zinc-800/60", border: "border-zinc-700/50", text: "text-zinc-500", glow: "", bar: "bg-zinc-700" },
  BLOCKED: { bg: "bg-zinc-800/60", border: "border-zinc-700/50", text: "text-zinc-600", glow: "", bar: "bg-zinc-700" },
  FROZEN: { bg: "bg-cyan-500/10", border: "border-cyan-500/30", text: "text-cyan-400", glow: "", bar: "bg-cyan-500" },
};

function getStatusIcon(status?: SDBuildStatus, size = 18) {
  if (status === "RUNNING")
    return (
      <motion.div animate={{ rotate: 360 }} transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}>
        <Loader2 size={size} className="text-blue-400" />
      </motion.div>
    );
  if (status === "SUCCESS") return <CheckCircle2 size={size} className="text-emerald-400" />;
  if (status === "FAILURE") return <XCircle size={size} className="text-red-400" />;
  if (status === "ABORTED") return <Ban size={size} className="text-yellow-400" />;
  if (status === "FROZEN") return <Snowflake size={size} className="text-cyan-400" />;
  if (status === "BLOCKED") return <Lock size={size} className="text-zinc-500" />;
  return <Clock size={size} className="text-zinc-600" />;
}

function formatDuration(seconds?: number): string {
  if (!seconds) return "";
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  if (m === 0) return `${s}s`;
  return `${m}m ${s}s`;
}

interface FullPipelineViewerProps {
  pipeline: SDPipeline;
  builds: SDBuild[];
  isOpen: boolean;
  onClose: () => void;
}

export function FullPipelineViewer({ pipeline, builds, isOpen, onClose }: FullPipelineViewerProps) {
  const { nodes, edges } = pipeline.workflowGraph;
  const latestBuild = builds[0];

  // Build job status map
  const jobStatusMap = new Map<number, { status: SDBuildStatus; build?: SDBuild }>();
  builds.forEach((b) => jobStatusMap.set(b.jobId, { status: b.status, build: b }));

  // Compute levels
  const levels = computeLevels(nodes.map((n) => n.name), edges);
  const levelGroups = new Map<number, typeof nodes>();
  nodes.forEach((node) => {
    const level = levels.get(node.name) ?? 0;
    if (!levelGroups.has(level)) levelGroups.set(level, []);
    levelGroups.get(level)!.push(node);
  });
  const maxLevel = Math.max(...levels.values(), 0);

  // Find edges for drawing connections
  const getNodeLevel = (name: string) => levels.get(name) ?? 0;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50"
            onClick={onClose}
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 30 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 30 }}
            transition={{ type: "spring", stiffness: 400, damping: 30 }}
            className="fixed top-[5%] left-1/2 -translate-x-1/2 z-50
              w-full max-w-4xl max-h-[90vh] bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-3 border-b border-zinc-800 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-blue-500/10 border border-blue-500/20">
                  <Workflow size={16} className="text-blue-400" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-zinc-100">Full Pipeline</h2>
                  <p className="text-xs text-zinc-500">{pipeline.name} · Pipeline #{pipeline.id}</p>
                </div>
              </div>
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={onClose}
                className="p-1.5 rounded-lg hover:bg-zinc-800 text-zinc-400 transition-colors"
              >
                <X size={16} />
              </motion.button>
            </div>

            {/* Pipeline info bar */}
            {latestBuild && (
              <div className="px-5 py-2.5 border-b border-zinc-800/50 bg-zinc-900/50">
                <div className="flex items-center gap-4 text-xs">
                  <div className="flex items-center gap-1.5 text-zinc-400">
                    <GitCommit size={11} className="text-zinc-500" />
                    <span className="font-mono text-zinc-300">{latestBuild.commit.sha}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-zinc-400">
                    <GitBranch size={11} className="text-zinc-500" />
                    <span className="font-mono">{pipeline.scmRepo.branch}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-zinc-400">
                    <User size={11} className="text-zinc-500" />
                    <span>{latestBuild.commit.author.username}</span>
                  </div>
                  {latestBuild.meta?.["meta.version"] != null && (
                    <div className="flex items-center gap-1 text-zinc-400">
                      <Tag size={10} className="text-zinc-500" />
                      <span className="font-mono">{String(latestBuild.meta["meta.version"])}</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Full pipeline graph */}
            <div className="flex-1 overflow-auto p-6">
              <div className="flex items-start justify-center gap-0 min-w-fit">
                {Array.from({ length: maxLevel + 1 }, (_, level) => {
                  const nodesAtLevel = levelGroups.get(level) ?? [];

                  return (
                    <div key={level} className="flex flex-col items-center gap-4">
                      {nodesAtLevel.map((node, nodeIdx) => {
                        const isTrigger = node.name.startsWith("~");
                        const jobInfo = node.id ? jobStatusMap.get(node.id) : undefined;
                        const status = jobInfo?.status;
                        const build = jobInfo?.build;
                        const styles = STATUS_STYLES[status ?? (isTrigger ? "QUEUED" : "QUEUED")];
                        const displayName = node.displayName ?? node.name;

                        const incomingEdges = edges.filter((e) => e.dest === node.name);
                        const outgoingEdges = edges.filter((e) => e.src === node.name);
                        const isJoin = incomingEdges.some((e) => e.join);

                        // Compute step progress if build exists
                        const stepsTotal = build?.steps.length ?? 0;
                        const stepsDone = build?.steps.filter((s) => s.endTime).length ?? 0;

                        return (
                          <div key={node.name} className="flex items-center">
                            {/* Connector */}
                            {level > 0 && (
                              <svg width="48" height="48" className="shrink-0" style={{ marginRight: -2 }}>
                                <motion.line
                                  x1="0" y1="24" x2="42" y2="24"
                                  stroke={
                                    status === "SUCCESS" ? "#34d399" :
                                    status === "RUNNING" ? "#60a5fa" :
                                    status === "FAILURE" ? "#f87171" :
                                    "#3f3f46"
                                  }
                                  strokeWidth="2"
                                  strokeDasharray={status ? undefined : "6 4"}
                                  initial={{ pathLength: 0 }}
                                  animate={{ pathLength: 1 }}
                                  transition={{ delay: level * 0.15, duration: 0.4 }}
                                />
                                <motion.polygon
                                  points="38,20 46,24 38,28"
                                  fill={
                                    status === "SUCCESS" ? "#34d399" :
                                    status === "RUNNING" ? "#60a5fa" :
                                    status === "FAILURE" ? "#f87171" :
                                    "#3f3f46"
                                  }
                                  initial={{ opacity: 0 }}
                                  animate={{ opacity: 1 }}
                                  transition={{ delay: level * 0.15 + 0.3 }}
                                />
                              </svg>
                            )}

                            {/* Node */}
                            <motion.div
                              initial={{ scale: 0, opacity: 0 }}
                              animate={{ scale: 1, opacity: 1 }}
                              transition={{
                                delay: level * 0.12 + nodeIdx * 0.06,
                                type: "spring",
                                stiffness: 400,
                                damping: 25,
                              }}
                              className={`relative rounded-2xl border ${styles.border} ${styles.bg} ${styles.glow}
                                transition-all duration-200 shrink-0 ${
                                  isTrigger ? "px-4 py-2" : "min-w-[180px] p-4"
                                }`}
                            >
                              {/* Running pulse */}
                              {status === "RUNNING" && (
                                <motion.div
                                  className="absolute -inset-px rounded-2xl border-2 border-blue-400/20"
                                  animate={{ opacity: [0, 0.5, 0], scale: [1, 1.01, 1] }}
                                  transition={{ duration: 2, repeat: Infinity }}
                                />
                              )}

                              {isTrigger ? (
                                <div className="flex items-center gap-2">
                                  <Play size={12} className="text-zinc-400" />
                                  <span className="text-xs font-mono text-zinc-400">
                                    {node.name.replace("~", "")}
                                  </span>
                                </div>
                              ) : (
                                <div>
                                  {/* Header */}
                                  <div className="flex items-center gap-2.5 mb-2">
                                    {getStatusIcon(status, 20)}
                                    <div className="min-w-0">
                                      <p className={`text-sm font-semibold font-mono ${styles.text} truncate`}>
                                        {displayName}
                                      </p>
                                      {displayName !== node.name && (
                                        <p className="text-[10px] text-zinc-600 font-mono">{node.name}</p>
                                      )}
                                    </div>
                                  </div>

                                  {/* Join badge */}
                                  {isJoin && (
                                    <div className="flex items-center gap-1 text-xs text-zinc-500 mb-2 bg-zinc-800/50 rounded px-2 py-0.5 w-fit">
                                      <GitMerge size={10} />
                                      <span>join ({incomingEdges.length} inputs)</span>
                                    </div>
                                  )}

                                  {/* Step progress */}
                                  {stepsTotal > 0 && (
                                    <div className="mb-2">
                                      <div className="flex items-center justify-between text-xs mb-1">
                                        <span className="text-zinc-500">Steps</span>
                                        <span className={`font-mono ${styles.text}`}>
                                          {stepsDone}/{stepsTotal}
                                        </span>
                                      </div>
                                      <div className="h-2 bg-zinc-800 rounded-full overflow-hidden">
                                        <motion.div
                                          className={`h-full rounded-full ${styles.bar}`}
                                          initial={{ width: 0 }}
                                          animate={{ width: `${stepsTotal > 0 ? (stepsDone / stepsTotal) * 100 : 0}%` }}
                                          transition={{ type: "spring", stiffness: 200, damping: 20 }}
                                        />
                                      </div>
                                    </div>
                                  )}

                                  {/* Duration / status */}
                                  <div className="flex items-center gap-1.5 text-xs text-zinc-500">
                                    <Clock size={11} />
                                    {status === "RUNNING" ? (
                                      <motion.span
                                        animate={{ opacity: [1, 0.4] }}
                                        transition={{ duration: 1, repeat: Infinity }}
                                        className="text-blue-400 font-mono"
                                      >
                                        running...
                                      </motion.span>
                                    ) : build?.duration ? (
                                      <span className="font-mono">{formatDuration(build.duration)}</span>
                                    ) : (
                                      <span>waiting</span>
                                    )}
                                  </div>

                                  {/* Fan-out indicator */}
                                  {outgoingEdges.length > 1 && (
                                    <div className="mt-2 text-[10px] text-zinc-600">
                                      fan-out → {outgoingEdges.length} jobs
                                    </div>
                                  )}
                                </div>
                              )}
                            </motion.div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Footer legend */}
            <div className="px-5 py-2.5 border-t border-zinc-800 flex items-center justify-between text-xs text-zinc-600 shrink-0">
              <span>
                {nodes.filter((n) => !n.name.startsWith("~")).length} jobs · {edges.length} dependencies
              </span>
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" /> success</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-blue-400 inline-block" /> running</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-400 inline-block" /> failed</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-zinc-500 inline-block" /> queued</span>
                <span className="flex items-center gap-1"><GitMerge size={10} /> join</span>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

function computeLevels(
  nodeNames: string[],
  edges: { src: string; dest: string }[]
): Map<string, number> {
  const levels = new Map<string, number>();
  const adjacency = new Map<string, string[]>();
  nodeNames.forEach((n) => adjacency.set(n, []));
  edges.forEach((e) => adjacency.get(e.src)?.push(e.dest));

  const hasIncoming = new Set(edges.map((e) => e.dest));
  const roots = nodeNames.filter((n) => !hasIncoming.has(n));
  const queue = roots.map((r) => ({ name: r, level: 0 }));

  while (queue.length > 0) {
    const { name, level } = queue.shift()!;
    const current = levels.get(name);
    if (current !== undefined && current >= level) continue;
    levels.set(name, level);
    for (const dest of adjacency.get(name) ?? []) {
      queue.push({ name: dest, level: level + 1 });
    }
  }
  return levels;
}
