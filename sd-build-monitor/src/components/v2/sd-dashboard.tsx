"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence, Reorder } from "motion/react";
import { useSDStore, getFilteredPipelines } from "@/lib/sd-store";
import { SDPipelineCard } from "./sd-pipeline-card";
import { NotificationStack } from "./notifications";
import { SDActionLog } from "@/components/action-log";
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
  Search,
  Keyboard,
  LayoutList,
  Grid3X3,
} from "lucide-react";

const filterButtons = [
  { key: "all" as const, label: "All", icon: LayoutGrid, shortcut: "1" },
  { key: "running" as const, label: "Running", icon: Activity, shortcut: "2" },
  { key: "failed" as const, label: "Failed", icon: XCircle, shortcut: "3" },
  { key: "success" as const, label: "Passed", icon: CheckCircle2, shortcut: "4" },
];

export function SDDashboard() {
  const {
    pipelines,
    builds,
    pipelineOrder,
    filter,
    setFilter,
    viewMode,
    setViewMode,
    searchQuery,
    setSearchQuery,
    reorderPipelines,
    tick,
    isSimulating,
    setSimulating,
  } = useSDStore();

  const [showSearch, setShowSearch] = useState(false);

  // Real-time simulation tick
  useEffect(() => {
    if (!isSimulating) return;
    const interval = setInterval(tick, 2000);
    return () => clearInterval(interval);
  }, [isSimulating, tick]);

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      // Don't trigger in inputs
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      switch (e.key) {
        case "/":
          e.preventDefault();
          setShowSearch(true);
          break;
        case "Escape":
          setShowSearch(false);
          setSearchQuery("");
          break;
        case "1": setFilter("all"); break;
        case "2": setFilter("running"); break;
        case "3": setFilter("failed"); break;
        case "4": setFilter("success"); break;
        case " ":
          e.preventDefault();
          setSimulating(!isSimulating);
          break;
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [isSimulating, setFilter, setSimulating, setSearchQuery]);

  const orderedPipelines = pipelineOrder
    .map((id) => pipelines.find((p) => p.id === id)!)
    .filter(Boolean);

  const filtered = getFilteredPipelines(orderedPipelines, builds, filter, searchQuery);

  const runningCount = pipelines.filter((p) => builds[p.id]?.some((b) => b.status === "RUNNING")).length;
  const failedCount = pipelines.filter((p) => builds[p.id]?.some((b) => b.status === "FAILURE")).length;
  const successCount = pipelines.filter((p) => {
    const pBuilds = builds[p.id];
    return pBuilds?.length > 0 && pBuilds.every((b) => b.status === "SUCCESS");
  }).length;

  return (
    <div className="min-h-screen bg-zinc-950">
      <NotificationStack />

      {/* Header */}
      <motion.header
        initial={{ y: -40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
        className="sticky top-0 z-40 bg-zinc-950/80 backdrop-blur-xl border-b border-white/5"
      >
        <div className="max-w-[1400px] mx-auto px-6 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <motion.div
                animate={{ rotate: [0, 360] }}
                transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
              >
                <Zap size={22} className="text-blue-400" />
              </motion.div>
              <div>
                <h1 className="text-2xl font-bold text-zinc-100 tracking-tight">
                  SCREW<span className="text-purple-500 font-extrabold italic" style={{ fontFamily: "'Georgia', 'Times New Roman', serif", letterSpacing: "-0.02em" }}>Y!</span>
                  <span className="ml-2 text-xs font-normal text-blue-400/60 bg-blue-500/10 px-1.5 py-0.5 rounded align-middle">
                    v2
                  </span>
                </h1>
                <p className="text-sm text-zinc-300">Core Mail Data/LSG at Yahoo</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {/* Search */}
              <AnimatePresence>
                {showSearch && (
                  <motion.div
                    initial={{ width: 0, opacity: 0 }}
                    animate={{ width: 200, opacity: 1 }}
                    exit={{ width: 0, opacity: 0 }}
                    transition={{ type: "spring", stiffness: 400, damping: 30 }}
                  >
                    <div className="relative">
                      <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-500" />
                      <input
                        autoFocus
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Escape") {
                            setShowSearch(false);
                            setSearchQuery("");
                          }
                        }}
                        placeholder="Search pipelines..."
                        className="w-full bg-zinc-800/50 border border-zinc-700 rounded-lg pl-8 pr-3 py-1.5 text-xs text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-blue-500/50"
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {!showSearch && (
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setShowSearch(true)}
                  className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-300 hover:bg-white/5 transition-colors"
                  title="Search (press /)"
                >
                  <Search size={16} />
                </motion.button>
              )}

              {/* Simulation toggle */}
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setSimulating(!isSimulating)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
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
                  </>
                ) : (
                  <>
                    <div className="w-1.5 h-1.5 rounded-full bg-zinc-500" />
                    Paused
                  </>
                )}
              </motion.button>

              {/* Stats */}
              <div className="flex items-center gap-2 text-xs">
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
                <div className="h-3 w-px bg-zinc-800" />
                <span className="h-2 w-2 rounded-full bg-red-400 inline-block" />
                <span className="text-red-400 font-mono font-medium">{failedCount}</span>
                <div className="h-3 w-px bg-zinc-800" />
                <span className="h-2 w-2 rounded-full bg-emerald-400 inline-block" />
                <span className="text-emerald-400 font-mono font-medium">{successCount}</span>
              </div>
            </div>
          </div>
        </div>
      </motion.header>

      {/* Filters */}
      <div className="max-w-[1400px] mx-auto px-6 pt-4 pb-2">
        <motion.div
          className="flex items-center justify-between"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <div className="flex items-center gap-1.5">
            <Filter size={13} className="text-zinc-600 mr-1" />
            {filterButtons.map((btn) => {
              const isActive = filter === btn.key;
              const Icon = btn.icon;
              return (
                <motion.button
                  key={btn.key}
                  onClick={() => setFilter(btn.key)}
                  className={`relative flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                    isActive ? "text-zinc-100" : "text-zinc-500 hover:text-zinc-300 hover:bg-white/5"
                  }`}
                  whileTap={{ scale: 0.95 }}
                >
                  {isActive && (
                    <motion.div
                      layoutId="v2-filter-active"
                      className="absolute inset-0 bg-white/10 rounded-md border border-white/10"
                      transition={{ type: "spring", stiffness: 500, damping: 35 }}
                    />
                  )}
                  <Icon size={13} className="relative z-10" />
                  <span className="relative z-10">{btn.label}</span>
                  <kbd className="relative z-10 hidden sm:inline text-[10px] text-zinc-600 ml-1 bg-zinc-800/50 px-1 rounded">
                    {btn.shortcut}
                  </kbd>
                </motion.button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center gap-1 text-xs text-zinc-600">
              <Keyboard size={12} />
              <span>/ search</span>
              <span className="mx-1">·</span>
              <span>space pause</span>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Main content */}
      <div className="max-w-[1400px] mx-auto px-6 py-3">
        <div className="grid grid-cols-1 xl:grid-cols-4 gap-4">
          {/* Pipeline list */}
          <div className="xl:col-span-3">
            <Reorder.Group
              axis="y"
              values={filtered.map((p) => p.id)}
              onReorder={(newOrder) => {
                const ids = newOrder as number[];
                ids.forEach((id, newIdx) => {
                  const origIdx = pipelineOrder.indexOf(id);
                  if (origIdx !== newIdx) {
                    reorderPipelines(origIdx, newIdx);
                  }
                });
              }}
              className="grid gap-3"
            >
              <AnimatePresence mode="popLayout">
                {filtered.map((pipeline, i) => (
                  <Reorder.Item
                    key={pipeline.id}
                    value={pipeline.id}
                    className="list-none"
                    whileDrag={{
                      scale: 1.02,
                      boxShadow: "0 25px 60px rgba(0,0,0,0.5)",
                      zIndex: 50,
                    }}
                    transition={{ type: "spring", stiffness: 300, damping: 25 }}
                  >
                    <SDPipelineCard
                      pipeline={pipeline}
                      builds={builds[pipeline.id] ?? []}
                      index={i}
                    />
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
                <p className="text-lg">
                  {searchQuery ? `No results for "${searchQuery}"` : "No pipelines match this filter"}
                </p>
                <p className="text-sm mt-1">
                  {searchQuery ? "Try a different search term" : "Try selecting a different view"}
                </p>
              </motion.div>
            )}
          </div>

          {/* Sidebar */}
          <div className="xl:col-span-1">
            <div className="sticky top-16 space-y-4">
              {/* Overview */}
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 }}
                className="rounded-xl bg-zinc-900/60 border border-zinc-800/50 p-4"
              >
                <h3 className="text-xs font-medium text-zinc-500 uppercase tracking-wider mb-3">
                  Overview
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  <div className="bg-zinc-800/50 rounded-lg p-2.5 text-center">
                    <p className="text-xl font-bold text-zinc-100 font-mono">{pipelines.length}</p>
                    <p className="text-[10px] text-zinc-500 mt-0.5">Pipelines</p>
                  </div>
                  <div className="bg-zinc-800/50 rounded-lg p-2.5 text-center">
                    <p className="text-xl font-bold text-blue-400 font-mono">{runningCount}</p>
                    <p className="text-[10px] text-zinc-500 mt-0.5">Active</p>
                  </div>
                  <div className="bg-zinc-800/50 rounded-lg p-2.5 text-center">
                    <p className="text-xl font-bold text-emerald-400 font-mono">{successCount}</p>
                    <p className="text-[10px] text-zinc-500 mt-0.5">Passed</p>
                  </div>
                  <div className="bg-zinc-800/50 rounded-lg p-2.5 text-center">
                    <p className="text-xl font-bold text-red-400 font-mono">{failedCount}</p>
                    <p className="text-[10px] text-zinc-500 mt-0.5">Failed</p>
                  </div>
                </div>
              </motion.div>

              {/* Auth info */}
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.25 }}
                className="rounded-xl bg-zinc-900/60 border border-zinc-800/50 p-4"
              >
                <h3 className="text-xs font-medium text-zinc-500 uppercase tracking-wider mb-2">
                  Session
                </h3>
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-full bg-blue-500/20 flex items-center justify-center text-blue-400 text-xs font-bold">
                    D
                  </div>
                  <div>
                    <p className="text-xs text-zinc-300 font-medium">developer</p>
                    <p className="text-[10px] text-zinc-600">operator · github</p>
                  </div>
                </div>
                <p className="text-[10px] text-zinc-600 mt-2 italic">
                  Auth: Git OAuth (Athenz BFF ready)
                </p>
              </motion.div>

              {/* Action log - reuse from v1 */}
              <SDActionLog />
            </div>
          </div>
        </div>
      </div>

      {/* Footer pulse */}
      <div className="fixed bottom-0 left-0 right-0 h-px">
        <motion.div
          className="h-full bg-gradient-to-r from-transparent via-blue-500/30 to-transparent"
          animate={{ x: ["-100%", "100%"] }}
          transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
        />
      </div>
    </div>
  );
}
