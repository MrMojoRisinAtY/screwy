"use client";

import { motion, AnimatePresence } from "motion/react";
import type { BuildStep } from "@/lib/mock-data";
import { StatusIcon } from "./status-icon";
import { useDashboardStore } from "@/lib/store";
import { ChevronRight, Terminal, Clock } from "lucide-react";

function formatDuration(seconds?: number): string {
  if (!seconds) return "—";
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  if (m === 0) return `${s}s`;
  return `${m}m ${s}s`;
}

export function StepViewer({ steps }: { steps: BuildStep[] }) {
  const { expandedSteps, toggleStep } = useDashboardStore();

  return (
    <div className="space-y-1">
      {steps.map((step, i) => {
        const isExpanded = expandedSteps.has(step.id);

        return (
          <motion.div
            key={step.id}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.05, type: "spring", stiffness: 300, damping: 25 }}
          >
            {/* Step header */}
            <button
              onClick={(e) => { e.stopPropagation(); toggleStep(step.id); }}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-white/5 transition-colors group"
            >
              <motion.div
                animate={{ rotate: isExpanded ? 90 : 0 }}
                transition={{ type: "spring", stiffness: 300, damping: 20 }}
              >
                <ChevronRight size={14} className="text-zinc-500 group-hover:text-zinc-300" />
              </motion.div>

              <StatusIcon status={step.status} size={14} />

              <span className="font-mono text-sm text-zinc-300 flex-1 text-left">
                {step.name}
              </span>

              <div className="flex items-center gap-1.5 text-xs text-zinc-500">
                <Clock size={11} />
                {step.status === "RUNNING" ? (
                  <RunningTimer startTime={step.startTime} />
                ) : (
                  formatDuration(step.duration)
                )}
              </div>
            </button>

            {/* Step log lines */}
            <AnimatePresence>
              {isExpanded && step.logLines && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ type: "spring", stiffness: 300, damping: 30 }}
                  className="overflow-hidden"
                >
                  <div className="ml-8 mr-2 mb-2 rounded-lg bg-black/40 border border-white/5 p-3">
                    <div className="flex items-center gap-2 text-xs text-zinc-500 mb-2 pb-2 border-b border-white/5">
                      <Terminal size={12} />
                      <span className="font-mono">{step.command}</span>
                    </div>
                    <div className="font-mono text-xs space-y-0.5">
                      {step.logLines.map((line, j) => (
                        <motion.div
                          key={j}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: j * 0.03 }}
                          className={`${
                            line.includes("FAIL") || line.includes("failed")
                              ? "text-red-400"
                              : line.includes("✓") || line.includes("passed") || line.includes("successfully")
                              ? "text-emerald-400"
                              : "text-zinc-400"
                          }`}
                        >
                          <span className="text-zinc-600 select-none mr-3">{String(j + 1).padStart(3)}</span>
                          {line}
                        </motion.div>
                      ))}
                      {step.status === "RUNNING" && (
                        <motion.span
                          animate={{ opacity: [1, 0] }}
                          transition={{ duration: 0.8, repeat: Infinity }}
                          className="text-blue-400"
                        >
                          █
                        </motion.span>
                      )}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        );
      })}
    </div>
  );
}

function RunningTimer({ startTime }: { startTime: string }) {
  // For a real app, this would use useEffect + setInterval.
  // For mock, show an animated placeholder.
  const elapsed = Math.floor((Date.now() - new Date(startTime).getTime()) / 1000);
  return (
    <motion.span
      animate={{ opacity: [1, 0.4] }}
      transition={{ duration: 1, repeat: Infinity }}
      className="text-blue-400 font-mono"
    >
      {formatDuration(elapsed)}
    </motion.span>
  );
}
