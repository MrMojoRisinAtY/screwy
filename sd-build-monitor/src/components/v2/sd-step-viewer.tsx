"use client";

import { motion, AnimatePresence } from "motion/react";
import type { SDStep, SDBuildStatus, SDLogLine } from "@/lib/sd-types";
import { useSDStore } from "@/lib/sd-store";
import { ChevronRight, Terminal, Clock, CheckCircle2, XCircle, Loader2, Circle } from "lucide-react";

function formatDuration(start?: string, end?: string): string {
  if (!start) return "—";
  const s = new Date(start).getTime();
  const e = end ? new Date(end).getTime() : Date.now();
  const secs = Math.floor((e - s) / 1000);
  const m = Math.floor(secs / 60);
  const sec = secs % 60;
  if (m === 0) return `${sec}s`;
  return `${m}m ${sec}s`;
}

function StepStatusIcon({ step }: { step: SDStep }) {
  if (step.code !== undefined && step.code !== 0)
    return <XCircle size={14} className="text-red-400" />;
  if (step.endTime && (step.code === 0 || step.code === undefined))
    return <CheckCircle2 size={14} className="text-emerald-400" />;
  if (step.startTime && !step.endTime)
    return (
      <motion.div animate={{ rotate: 360 }} transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}>
        <Loader2 size={14} className="text-blue-400" />
      </motion.div>
    );
  return <Circle size={14} className="text-zinc-600" />;
}

function getStepStatus(step: SDStep): SDBuildStatus {
  if (step.code !== undefined && step.code !== 0) return "FAILURE";
  if (step.endTime) return "SUCCESS";
  if (step.startTime && !step.endTime) return "RUNNING";
  return "QUEUED";
}

interface SDStepViewerProps {
  steps: SDStep[];
  buildId: number;
  buildStatus: SDBuildStatus;
}

export function SDStepViewer({ steps, buildId, buildStatus }: SDStepViewerProps) {
  const { expandedSteps, toggleStep, expandedLogs, loadStepLogs } = useSDStore();

  return (
    <div className="space-y-0.5">
      {steps.map((step, i) => {
        const stepKey = `${buildId}-${step.name}`;
        const isExpanded = expandedSteps.has(stepKey);
        const logs = expandedLogs.get(stepKey);
        const status = getStepStatus(step);
        const isSetupStep = step.name.startsWith("sd-setup") || step.name.startsWith("sd-teardown");

        return (
          <motion.div
            key={stepKey}
            initial={{ opacity: 0, x: -15 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.04, type: "spring", stiffness: 350, damping: 30 }}
          >
            <button
              onClick={(e) => {
                e.stopPropagation();
                toggleStep(stepKey);
                if (!isExpanded && !logs) {
                  loadStepLogs(stepKey, step.name, buildStatus);
                }
              }}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-colors group ${
                isExpanded ? "bg-white/5" : "hover:bg-white/[0.03]"
              }`}
            >
              <motion.div
                animate={{ rotate: isExpanded ? 90 : 0 }}
                transition={{ type: "spring", stiffness: 400, damping: 25 }}
              >
                <ChevronRight size={12} className="text-zinc-600 group-hover:text-zinc-400" />
              </motion.div>

              <StepStatusIcon step={step} />

              <span className={`font-mono text-xs flex-1 text-left ${
                isSetupStep ? "text-zinc-500 italic" : "text-zinc-300"
              }`}>
                {step.name}
              </span>

              {/* Exit code badge */}
              {step.code !== undefined && step.code !== 0 && (
                <span className="text-xs bg-red-500/20 text-red-400 px-1.5 py-0.5 rounded font-mono">
                  exit {step.code}
                </span>
              )}

              <div className="flex items-center gap-1.5 text-xs text-zinc-500">
                <Clock size={10} />
                {status === "RUNNING" ? (
                  <motion.span
                    animate={{ opacity: [1, 0.4] }}
                    transition={{ duration: 1, repeat: Infinity }}
                    className="text-blue-400 font-mono"
                  >
                    {formatDuration(step.startTime)}
                  </motion.span>
                ) : (
                  <span className="font-mono">{formatDuration(step.startTime, step.endTime)}</span>
                )}
              </div>
            </button>

            {/* Log viewer */}
            <AnimatePresence>
              {isExpanded && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ type: "spring", stiffness: 300, damping: 30 }}
                  className="overflow-hidden"
                >
                  <div className="ml-7 mr-2 mb-1.5 rounded-lg bg-black/50 border border-white/5 overflow-hidden">
                    {/* Command header */}
                    {step.command && (
                      <div className="flex items-center gap-2 text-xs text-zinc-500 px-3 py-2 border-b border-white/5 bg-zinc-900/50">
                        <Terminal size={11} />
                        <span className="font-mono text-zinc-400">{step.command}</span>
                      </div>
                    )}

                    {/* Log lines */}
                    <div className="p-3 max-h-64 overflow-y-auto font-mono text-xs leading-relaxed">
                      {logs ? (
                        logs.map((line, j) => (
                          <motion.div
                            key={j}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ delay: j * 0.02 }}
                            className={`whitespace-pre-wrap ${
                              line.m.includes("FAIL") || line.m.includes("ERR") || line.m.includes("Error")
                                ? "text-red-400"
                                : line.m.includes("PASS") || line.m.includes("✓") || line.m.includes("success")
                                ? "text-emerald-400"
                                : line.m.includes("warn")
                                ? "text-yellow-400"
                                : line.m.startsWith("$")
                                ? "text-cyan-400"
                                : "text-zinc-400"
                            }`}
                          >
                            <span className="text-zinc-700 select-none mr-3 inline-block w-6 text-right">
                              {line.n + 1}
                            </span>
                            {line.m}
                          </motion.div>
                        ))
                      ) : (
                        <span className="text-zinc-600 italic">Loading logs...</span>
                      )}

                      {status === "RUNNING" && (
                        <motion.span
                          animate={{ opacity: [1, 0] }}
                          transition={{ duration: 0.8, repeat: Infinity }}
                          className="text-blue-400 ml-9"
                        >
                          █
                        </motion.span>
                      )}
                    </div>

                    {/* Log footer */}
                    {step.lines !== undefined && (
                      <div className="px-3 py-1.5 border-t border-white/5 text-xs text-zinc-600 bg-zinc-900/30">
                        {step.lines} lines total
                      </div>
                    )}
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
