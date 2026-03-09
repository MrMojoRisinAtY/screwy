"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { useDashboardStore } from "@/lib/store";
import type { Pipeline, BuildStatus } from "@/lib/mock-data";
import { X, Plus, GitBranch } from "lucide-react";

const PRESET_PIPELINES = [
  { name: "screwdriver-cd/queue-service", scmUrl: "https://github.com/screwdriver-cd/queue-service" },
  { name: "screwdriver-cd/store", scmUrl: "https://github.com/screwdriver-cd/store" },
  { name: "screwdriver-cd/executor-k8s", scmUrl: "https://github.com/screwdriver-cd/executor-k8s" },
  { name: "screwdriver-cd/data-schema", scmUrl: "https://github.com/screwdriver-cd/data-schema" },
  { name: "screwdriver-cd/config-parser", scmUrl: "https://github.com/screwdriver-cd/config-parser" },
];

function createPipelineFromTemplate(name: string, scmUrl: string): Pipeline {
  const id = `pipeline-${Date.now()}`;
  const now = new Date().toISOString();
  const stepNames = ["sd-setup-launcher", "install", "lint", "test", "build", "publish"];

  const steps = stepNames.map((sn) => ({
    id: `${id}-main-${sn}`,
    name: sn,
    status: "QUEUED" as BuildStatus,
    startTime: "",
    command: sn,
    logLines: [] as string[],
  }));

  // Start the first step
  steps[0].status = "RUNNING";
  steps[0].startTime = now;

  return {
    id,
    name,
    scmUrl,
    branch: "main",
    lastRunTime: now,
    jobs: [
      { id: `${id}-main`, name: "main", status: "RUNNING", startTime: now, steps },
      { id: `${id}-test`, name: "integration-test", status: "QUEUED", startTime: "", steps: [] },
      { id: `${id}-publish`, name: "publish", status: "QUEUED", startTime: "", steps: [] },
    ],
    builds: [
      {
        id: `build-${Date.now()}`,
        jobId: `${id}-main`,
        buildNumber: 1,
        status: "RUNNING",
        commit: {
          sha: Math.random().toString(36).slice(2, 9),
          message: "Initial build trigger",
          author: "developer",
          branch: "main",
        },
        startTime: now,
        steps,
      },
    ],
  };
}

interface AddPipelineModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AddPipelineModal({ isOpen, onClose }: AddPipelineModalProps) {
  const { addPipeline, pipelines } = useDashboardStore();
  const [customName, setCustomName] = useState("");
  const [customUrl, setCustomUrl] = useState("");

  const existingNames = new Set(pipelines.map((p) => p.name));

  const handleAddPreset = (preset: (typeof PRESET_PIPELINES)[0]) => {
    const pipeline = createPipelineFromTemplate(preset.name, preset.scmUrl);
    addPipeline(pipeline);
  };

  const handleAddCustom = () => {
    if (!customName.trim()) return;
    const pipeline = createPipelineFromTemplate(
      customName.trim(),
      customUrl.trim() || `https://github.com/${customName.trim()}`
    );
    addPipeline(pipeline);
    setCustomName("");
    setCustomUrl("");
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
            onClick={onClose}
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ type: "spring", stiffness: 400, damping: 30 }}
            className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50
              w-full max-w-lg bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-zinc-800">
              <div className="flex items-center gap-2">
                <Plus size={18} className="text-blue-400" />
                <h2 className="text-sm font-semibold text-zinc-100">Add Pipeline</h2>
              </div>
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={onClose}
                className="p-1 rounded-md hover:bg-zinc-800 text-zinc-400 transition-colors"
              >
                <X size={16} />
              </motion.button>
            </div>

            {/* Presets */}
            <div className="p-4">
              <h3 className="text-xs font-medium text-zinc-500 uppercase tracking-wider mb-3">
                Quick Add
              </h3>
              <div className="space-y-2">
                {PRESET_PIPELINES.map((preset) => {
                  const alreadyAdded = existingNames.has(preset.name);
                  return (
                    <motion.button
                      key={preset.name}
                      whileHover={alreadyAdded ? {} : { x: 4 }}
                      whileTap={alreadyAdded ? {} : { scale: 0.98 }}
                      onClick={() => !alreadyAdded && handleAddPreset(preset)}
                      disabled={alreadyAdded}
                      className={`w-full flex items-center gap-3 p-3 rounded-lg border transition-colors text-left ${
                        alreadyAdded
                          ? "border-zinc-800 bg-zinc-800/30 opacity-40 cursor-not-allowed"
                          : "border-zinc-800 hover:border-blue-500/30 hover:bg-blue-500/5 cursor-pointer"
                      }`}
                    >
                      <GitBranch size={14} className="text-zinc-500 shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-zinc-300 font-mono truncate">{preset.name}</p>
                        <p className="text-xs text-zinc-600 truncate">{preset.scmUrl}</p>
                      </div>
                      {alreadyAdded ? (
                        <span className="text-xs text-zinc-600">Added</span>
                      ) : (
                        <Plus size={14} className="text-zinc-500" />
                      )}
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* Custom */}
            <div className="p-4 pt-0">
              <h3 className="text-xs font-medium text-zinc-500 uppercase tracking-wider mb-3">
                Custom Pipeline
              </h3>
              <div className="space-y-2">
                <input
                  type="text"
                  placeholder="org/repo-name"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  className="w-full bg-zinc-800/50 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-200 font-mono placeholder:text-zinc-600 focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/20"
                />
                <input
                  type="text"
                  placeholder="https://github.com/org/repo (optional)"
                  value={customUrl}
                  onChange={(e) => setCustomUrl(e.target.value)}
                  className="w-full bg-zinc-800/50 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-zinc-200 font-mono placeholder:text-zinc-600 focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/20"
                />
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleAddCustom}
                  disabled={!customName.trim()}
                  className="w-full py-2 rounded-lg bg-blue-500/20 border border-blue-500/30 text-blue-400 text-sm font-medium hover:bg-blue-500/30 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  Add Pipeline
                </motion.button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
