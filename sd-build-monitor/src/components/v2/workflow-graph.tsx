"use client";

import { motion } from "motion/react";
import type { SDPipeline, SDBuild, SDBuildStatus, SDWorkflowEdge } from "@/lib/sd-types";
import { CheckCircle2, XCircle, Loader2, Clock, Play, GitMerge, Ban } from "lucide-react";

const STATUS_STYLES: Record<
  string,
  { bg: string; border: string; text: string; ring: string }
> = {
  RUNNING: { bg: "bg-blue-500/15", border: "border-blue-500/50", text: "text-blue-400", ring: "ring-blue-500/30" },
  SUCCESS: { bg: "bg-emerald-500/15", border: "border-emerald-500/50", text: "text-emerald-400", ring: "ring-emerald-500/30" },
  FAILURE: { bg: "bg-red-500/15", border: "border-red-500/50", text: "text-red-400", ring: "ring-red-500/30" },
  ABORTED: { bg: "bg-yellow-500/15", border: "border-yellow-500/50", text: "text-yellow-400", ring: "ring-yellow-500/30" },
  QUEUED: { bg: "bg-zinc-800/60", border: "border-zinc-700/50", text: "text-zinc-500", ring: "" },
  BLOCKED: { bg: "bg-zinc-800/60", border: "border-zinc-700/50", text: "text-zinc-600", ring: "" },
  FROZEN: { bg: "bg-cyan-500/10", border: "border-cyan-500/30", text: "text-cyan-400", ring: "" },
  trigger: { bg: "bg-zinc-800/40", border: "border-zinc-700/30", text: "text-zinc-500", ring: "" },
  undefined: { bg: "bg-zinc-800/40", border: "border-zinc-700/30", text: "text-zinc-600", ring: "" },
};

function StatusIcon({ status, size = 14 }: { status?: SDBuildStatus; size?: number }) {
  if (status === "RUNNING")
    return (
      <motion.div animate={{ rotate: 360 }} transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}>
        <Loader2 size={size} className="text-blue-400" />
      </motion.div>
    );
  if (status === "SUCCESS") return <CheckCircle2 size={size} className="text-emerald-400" />;
  if (status === "FAILURE") return <XCircle size={size} className="text-red-400" />;
  if (status === "ABORTED") return <Ban size={size} className="text-yellow-400" />;
  return <Clock size={size} className="text-zinc-600" />;
}

interface WorkflowGraphProps {
  pipeline: SDPipeline;
  builds: SDBuild[];
  onNodeClick?: (nodeName: string) => void;
  selectedNode?: string | null;
}

export function WorkflowGraph({ pipeline, builds, onNodeClick, selectedNode }: WorkflowGraphProps) {
  const { nodes, edges } = pipeline.workflowGraph;

  // Build a map of jobId -> build status
  const jobStatusMap = new Map<number, SDBuildStatus>();
  builds.forEach((b) => jobStatusMap.set(b.jobId, b.status));

  // Compute levels for layout (BFS from trigger nodes)
  const levels = computeLevels(nodes.map((n) => n.name), edges);

  // Group nodes by level
  const levelGroups = new Map<number, typeof nodes>();
  nodes.forEach((node) => {
    const level = levels.get(node.name) ?? 0;
    if (!levelGroups.has(level)) levelGroups.set(level, []);
    levelGroups.get(level)!.push(node);
  });

  const maxLevel = Math.max(...levels.values(), 0);

  return (
    <div className="w-full overflow-x-auto" onClick={(e) => e.stopPropagation()}>
      <div className="flex items-start gap-0 min-w-fit py-3 px-2">
        {Array.from({ length: maxLevel + 1 }, (_, level) => {
          const nodesAtLevel = levelGroups.get(level) ?? [];

          return (
            <div key={level} className="flex flex-col items-center gap-3">
              {/* Connector from previous level */}
              {level > 0 && (
                <div className="absolute" style={{ left: -20 }}>
                  {/* drawn by edges below */}
                </div>
              )}

              <div className="flex flex-col gap-2">
                {nodesAtLevel.map((node, nodeIdx) => {
                  const isTrigger = node.name.startsWith("~");
                  const status = node.id ? jobStatusMap.get(node.id) : undefined;
                  const styles = STATUS_STYLES[status ?? (isTrigger ? "trigger" : "undefined")];
                  const isSelected = selectedNode === node.name;
                  const displayName = node.displayName ?? node.name;

                  // Find incoming edges for join indicator
                  const incomingEdges = edges.filter((e) => e.dest === node.name);
                  const isJoin = incomingEdges.some((e) => e.join);

                  return (
                    <div key={node.name} className="flex items-center">
                      {/* Connector line */}
                      {level > 0 && (
                        <svg width="32" height="40" className="shrink-0" style={{ marginRight: -1 }}>
                          <motion.line
                            x1="0" y1="20" x2="32" y2="20"
                            stroke={
                              status === "SUCCESS" ? "#34d399" :
                              status === "RUNNING" ? "#60a5fa" :
                              status === "FAILURE" ? "#f87171" :
                              "#3f3f46"
                            }
                            strokeWidth="2"
                            strokeDasharray={status ? undefined : "4 4"}
                            initial={{ pathLength: 0 }}
                            animate={{ pathLength: 1 }}
                            transition={{ delay: level * 0.15, duration: 0.3 }}
                          />
                          {/* Arrow */}
                          <motion.polygon
                            points="26,16 32,20 26,24"
                            fill={
                              status === "SUCCESS" ? "#34d399" :
                              status === "RUNNING" ? "#60a5fa" :
                              status === "FAILURE" ? "#f87171" :
                              "#3f3f46"
                            }
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ delay: level * 0.15 + 0.2 }}
                          />
                        </svg>
                      )}

                      {/* Node */}
                      <motion.div
                        initial={{ scale: 0, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{
                          delay: level * 0.12 + nodeIdx * 0.05,
                          type: "spring",
                          stiffness: 400,
                          damping: 25,
                        }}
                        whileHover={isTrigger ? {} : { scale: 1.06, y: -2 }}
                        whileTap={isTrigger ? {} : { scale: 0.96 }}
                        onClick={() => !isTrigger && onNodeClick?.(node.name)}
                        className={`relative rounded-xl border ${styles.border} ${styles.bg} shadow-lg
                          transition-all duration-200 shrink-0 ${
                            isTrigger
                              ? "px-3 py-1.5 cursor-default"
                              : "min-w-[120px] p-3 cursor-pointer"
                          } ${isSelected ? `ring-2 ring-offset-1 ring-offset-zinc-950 ${styles.ring}` : ""}`}
                      >
                        {/* Running pulse */}
                        {status === "RUNNING" && (
                          <motion.div
                            className="absolute -inset-px rounded-xl border-2 border-blue-400/20"
                            animate={{ opacity: [0, 0.5, 0], scale: [1, 1.015, 1] }}
                            transition={{ duration: 2, repeat: Infinity }}
                          />
                        )}

                        {isTrigger ? (
                          <div className="flex items-center gap-1.5">
                            <Play size={10} className={styles.text} />
                            <span className={`text-xs font-mono ${styles.text}`}>
                              {node.name.replace("~", "")}
                            </span>
                          </div>
                        ) : (
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <StatusIcon status={status} size={14} />
                              <span className={`text-xs font-semibold font-mono truncate ${styles.text}`}>
                                {displayName}
                              </span>
                            </div>

                            {/* Join indicator */}
                            {isJoin && (
                              <div className="flex items-center gap-1 text-xs text-zinc-600 mb-1">
                                <GitMerge size={10} />
                                <span>join</span>
                              </div>
                            )}

                            {/* Status text */}
                            {status === "RUNNING" && (
                              <motion.div
                                className="text-xs text-blue-400/70 font-mono"
                                animate={{ opacity: [1, 0.4] }}
                                transition={{ duration: 1, repeat: Infinity }}
                              >
                                running...
                              </motion.div>
                            )}
                            {!status && (
                              <div className="text-xs text-zinc-600 font-mono">waiting</div>
                            )}
                          </div>
                        )}
                      </motion.div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// BFS level computation for DAG layout
function computeLevels(
  nodeNames: string[],
  edges: SDWorkflowEdge[]
): Map<string, number> {
  const levels = new Map<string, number>();
  const adjacency = new Map<string, string[]>();

  nodeNames.forEach((n) => adjacency.set(n, []));
  edges.forEach((e) => {
    adjacency.get(e.src)?.push(e.dest);
  });

  // Find root nodes (no incoming edges)
  const hasIncoming = new Set(edges.map((e) => e.dest));
  const roots = nodeNames.filter((n) => !hasIncoming.has(n));

  // BFS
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
