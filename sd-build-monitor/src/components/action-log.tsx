"use client";

import { motion, AnimatePresence } from "motion/react";
import { useDashboardStore, type ActionLogEntry } from "@/lib/store";
import { useSDStore, type ActionLogEntry as SDActionLogEntry } from "@/lib/sd-store";
import { RotateCcw, Square, Play, Plus, Trash2, ScrollText } from "lucide-react";

type AnyActionEntry = ActionLogEntry | SDActionLogEntry;

const actionIcons: Record<string, typeof Play> = {
  restart: RotateCcw,
  stop: Square,
  trigger: Play,
  add: Plus,
  remove: Trash2,
};

const actionColors: Record<string, string> = {
  restart: "text-blue-400",
  stop: "text-red-400",
  trigger: "text-emerald-400",
  add: "text-cyan-400",
  remove: "text-zinc-400",
};

function formatTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

function ActionLogInner({ actionLog }: { actionLog: AnyActionEntry[] }) {
  if (actionLog.length === 0) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-xl bg-zinc-900/60 border border-zinc-800/50 p-4"
    >
      <div className="flex items-center gap-2 mb-3">
        <ScrollText size={14} className="text-zinc-500" />
        <h3 className="text-xs font-medium text-zinc-500 uppercase tracking-wider">
          Action Log
        </h3>
        <span className="text-xs text-zinc-600 font-mono">({actionLog.length})</span>
      </div>

      <div className="space-y-1 max-h-48 overflow-y-auto">
        <AnimatePresence mode="popLayout">
          {actionLog.slice(0, 10).map((entry) => {
            const Icon = actionIcons[entry.action] ?? Play;
            const color = actionColors[entry.action] ?? "text-zinc-400";

            return (
              <motion.div
                key={entry.id}
                initial={{ opacity: 0, x: -20, height: 0 }}
                animate={{ opacity: 1, x: 0, height: "auto" }}
                exit={{ opacity: 0, x: 20, height: 0 }}
                transition={{ type: "spring", stiffness: 400, damping: 30 }}
                className="flex items-center gap-2 py-1.5 px-2 rounded-md hover:bg-white/5 transition-colors"
              >
                <Icon size={12} className={color} />
                <span className="text-xs text-zinc-300 flex-1 truncate">{entry.message}</span>
                <span className="text-xs text-zinc-600 font-mono shrink-0">
                  {formatTime(entry.timestamp)}
                </span>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

// Default export uses v1 store — used by v1 dashboard
export function ActionLog() {
  const { actionLog } = useDashboardStore();
  return <ActionLogInner actionLog={actionLog} />;
}

// Named export for v2 — uses SD store
export function SDActionLog() {
  const { actionLog } = useSDStore();
  return <ActionLogInner actionLog={actionLog} />;
}
