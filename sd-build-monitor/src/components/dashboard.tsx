"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence, Reorder } from "motion/react";
import { useDashboardStore, getFilteredPipelines } from "@/lib/store";
import { PipelineCard } from "./pipeline-card";
import { AddPipelineModal } from "./add-pipeline-modal";
import { ActionLog } from "./action-log";
import {
  Activity,
  CheckCircle2,
  XCircle,
  LayoutGrid,
  Zap,
  Filter,
  Plus,
  Pause,
  Play,
} from "lucide-react";

const filterButtons = [
  { key: "all" as const, label: "All", icon: LayoutGrid },
  { key: "running" as const, label: "Running", icon: Activity },
  { key: "failed" as const, label: "Failed", icon: XCircle },
  { key: "success" as const, label: "Passed", icon: CheckCircle2 },
];

export function Dashboard() {
  const {
    pipelines,
    pipelineOrder,
    filter,
    setFilter,
    reorderPipelines,
    tick,
    isSimulating,
    setSimulating,
  } = useDashboardStore();

  const [showAddModal, setShowAddModal] = useState(false);

  // Real-time simulation tick — runs every 2 seconds
  useEffect(() => {
    if (!isSimulating) return;
    const interval = setInterval(() => {
      tick();
    }, 2000);
    return () => clearInterval(interval);
  }, [isSimulating, tick]);

  const orderedPipelines = pipelineOrder
    .map((id) => pipelines.find((p) => p.id === id)!)
    .filter(Boolean);

  const filtered = getFilteredPipelines(orderedPipelines, filter);

  const runningCount = pipelines.filter((p) => p.builds.some((b) => b.status === "RUNNING")).length;
  const failedCount = pipelines.filter((p) => p.builds.some((b) => b.status === "FAILURE")).length;
  const successCount = pipelines.filter((p) =>
    p.builds.length > 0 && p.builds.every((b) => b.status === "SUCCESS")
  ).length;

  return (
    <div className="min-h-screen bg-zinc-950">
      {/* Header */}
      <motion.header
        initial={{ y: -40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
        className="sticky top-0 z-40 bg-zinc-950/80 backdrop-blur-xl border-b border-white/5"
      >
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <motion.div
                animate={{ rotate: [0, 360] }}
                transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
              >
                <Zap size={24} className="text-blue-400" />
              </motion.div>
              <div>
                <h1 className="text-lg font-bold text-zinc-100 tracking-tight">
                  Screwdriver Build Monitor
                </h1>
                <p className="text-xs text-zinc-500">Real-time pipeline dashboard</p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              {/* Simulation toggle */}
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setSimulating(!isSimulating)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                  isSimulating
                    ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                    : "bg-zinc-800 border-zinc-700 text-zinc-400"
                }`}
              >
                {isSimulating ? (
                  <>
                    <motion.div
                      className="w-1.5 h-1.5 rounded-full bg-emerald-400"
                      animate={{ opacity: [1, 0.3] }}
                      transition={{ duration: 1, repeat: Infinity }}
                    />
                    Live
                    <Pause size={12} />
                  </>
                ) : (
                  <>
                    <div className="w-1.5 h-1.5 rounded-full bg-zinc-500" />
                    Paused
                    <Play size={12} />
                  </>
                )}
              </motion.button>

              {/* Live stats */}
              <motion.div
                className="flex items-center gap-2"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 }}
              >
                <div className="flex items-center gap-1.5 text-sm">
                  <span className="relative flex h-2 w-2">
                    {isSimulating && (
                      <motion.span
                        className="absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"
                        animate={{ scale: [1, 2], opacity: [0.75, 0] }}
                        transition={{ duration: 1.5, repeat: Infinity }}
                      />
                    )}
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-400" />
                  </span>
                  <span className="text-blue-400 font-mono font-medium">{runningCount}</span>
                  <span className="text-zinc-500">running</span>
                </div>
                <div className="h-4 w-px bg-zinc-800" />
                <div className="flex items-center gap-1.5 text-sm">
                  <span className="h-2 w-2 rounded-full bg-red-400" />
                  <span className="text-red-400 font-mono font-medium">{failedCount}</span>
                  <span className="text-zinc-500">failed</span>
                </div>
                <div className="h-4 w-px bg-zinc-800" />
                <div className="flex items-center gap-1.5 text-sm">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  <span className="text-emerald-400 font-mono font-medium">{successCount}</span>
                  <span className="text-zinc-500">passed</span>
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </motion.header>

      {/* Filters + Add */}
      <div className="max-w-7xl mx-auto px-6 pt-6 pb-2">
        <motion.div
          className="flex items-center justify-between"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
        >
          <div className="flex items-center gap-2">
            <Filter size={14} className="text-zinc-500 mr-1" />
            {filterButtons.map((btn) => {
              const isActive = filter === btn.key;
              const Icon = btn.icon;
              return (
                <motion.button
                  key={btn.key}
                  onClick={() => setFilter(btn.key)}
                  className={`relative flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? "text-zinc-100"
                      : "text-zinc-500 hover:text-zinc-300 hover:bg-white/5"
                  }`}
                  whileTap={{ scale: 0.95 }}
                >
                  {isActive && (
                    <motion.div
                      layoutId="filter-active"
                      className="absolute inset-0 bg-white/10 rounded-lg border border-white/10"
                      transition={{ type: "spring", stiffness: 400, damping: 30 }}
                    />
                  )}
                  <Icon size={14} className="relative z-10" />
                  <span className="relative z-10">{btn.label}</span>
                </motion.button>
              );
            })}
          </div>

          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-500/10 border border-blue-500/30 text-blue-400 text-sm font-medium hover:bg-blue-500/20 transition-colors"
          >
            <Plus size={14} />
            Add Pipeline
          </motion.button>
        </motion.div>
      </div>

      {/* Main content */}
      <div className="max-w-7xl mx-auto px-6 py-4">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
          {/* Pipeline list */}
          <div className="lg:col-span-3">
            <Reorder.Group
              axis="y"
              values={filtered.map((p) => p.id)}
              onReorder={(newOrder) => {
                const ids = newOrder as string[];
                ids.forEach((id, newIdx) => {
                  const origIdx = pipelineOrder.indexOf(id);
                  if (origIdx !== newIdx) {
                    reorderPipelines(origIdx, newIdx);
                  }
                });
              }}
              className="grid gap-4"
            >
              <AnimatePresence mode="popLayout">
                {filtered.map((pipeline, i) => (
                  <Reorder.Item
                    key={pipeline.id}
                    value={pipeline.id}
                    className="list-none"
                    whileDrag={{
                      scale: 1.02,
                      boxShadow: "0 20px 60px rgba(0,0,0,0.4)",
                      zIndex: 50,
                    }}
                    transition={{ type: "spring", stiffness: 300, damping: 25 }}
                  >
                    <PipelineCard pipeline={pipeline} index={i} />
                  </Reorder.Item>
                ))}
              </AnimatePresence>
            </Reorder.Group>

            {filtered.length === 0 && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-center py-20 text-zinc-500"
              >
                <p className="text-lg">No pipelines match this filter</p>
                <p className="text-sm mt-1">Try selecting a different view</p>
              </motion.div>
            )}
          </div>

          {/* Sidebar — Action Log */}
          <div className="lg:col-span-1">
            <div className="sticky top-24 space-y-4">
              {/* Summary card */}
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 }}
                className="rounded-xl bg-zinc-900/60 border border-zinc-800/50 p-4"
              >
                <h3 className="text-xs font-medium text-zinc-500 uppercase tracking-wider mb-3">
                  Overview
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-zinc-800/50 rounded-lg p-3 text-center">
                    <p className="text-2xl font-bold text-zinc-100 font-mono">{pipelines.length}</p>
                    <p className="text-xs text-zinc-500 mt-1">Pipelines</p>
                  </div>
                  <div className="bg-zinc-800/50 rounded-lg p-3 text-center">
                    <p className="text-2xl font-bold text-blue-400 font-mono">{runningCount}</p>
                    <p className="text-xs text-zinc-500 mt-1">Active</p>
                  </div>
                  <div className="bg-zinc-800/50 rounded-lg p-3 text-center">
                    <p className="text-2xl font-bold text-emerald-400 font-mono">{successCount}</p>
                    <p className="text-xs text-zinc-500 mt-1">Passed</p>
                  </div>
                  <div className="bg-zinc-800/50 rounded-lg p-3 text-center">
                    <p className="text-2xl font-bold text-red-400 font-mono">{failedCount}</p>
                    <p className="text-xs text-zinc-500 mt-1">Failed</p>
                  </div>
                </div>
              </motion.div>

              <ActionLog />
            </div>
          </div>
        </div>
      </div>

      {/* Footer pulse */}
      <div className="fixed bottom-0 left-0 right-0 h-px">
        <motion.div
          className="h-full bg-gradient-to-r from-transparent via-blue-500/40 to-transparent"
          animate={{ x: ["-100%", "100%"] }}
          transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
        />
      </div>

      {/* Add Pipeline Modal */}
      <AddPipelineModal isOpen={showAddModal} onClose={() => setShowAddModal(false)} />
    </div>
  );
}
