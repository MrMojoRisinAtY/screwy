"use client";

import { motion } from "motion/react";
import { CheckCircle2, XCircle, Loader2, Clock, Ban, Snowflake, Lock } from "lucide-react";

// Supports both v1 BuildStatus and v2 SDBuildStatus
type AnyStatus = string;

const statusConfig: Record<string, { color: string; bgColor: string; icon: typeof CheckCircle2; label: string }> = {
  RUNNING: { color: "text-blue-400", bgColor: "bg-blue-400/10", icon: Loader2, label: "Running" },
  SUCCESS: { color: "text-emerald-400", bgColor: "bg-emerald-400/10", icon: CheckCircle2, label: "Success" },
  FAILURE: { color: "text-red-400", bgColor: "bg-red-400/10", icon: XCircle, label: "Failed" },
  QUEUED: { color: "text-zinc-500", bgColor: "bg-zinc-500/10", icon: Clock, label: "Queued" },
  ABORTED: { color: "text-yellow-400", bgColor: "bg-yellow-400/10", icon: Ban, label: "Aborted" },
  COLLAPSED: { color: "text-zinc-600", bgColor: "bg-zinc-600/10", icon: Clock, label: "Collapsed" },
  BLOCKED: { color: "text-zinc-600", bgColor: "bg-zinc-600/10", icon: Lock, label: "Blocked" },
  FROZEN: { color: "text-cyan-400", bgColor: "bg-cyan-400/10", icon: Snowflake, label: "Frozen" },
  UNSTABLE: { color: "text-orange-400", bgColor: "bg-orange-400/10", icon: XCircle, label: "Unstable" },
};

const fallback = { color: "text-zinc-500", bgColor: "bg-zinc-500/10", icon: Clock, label: "Unknown" };

export function StatusIcon({ status, size = 16 }: { status: AnyStatus; size?: number }) {
  const config = statusConfig[status] ?? fallback;
  const Icon = config.icon;

  if (status === "RUNNING") {
    return (
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
      >
        <Icon size={size} className={config.color} />
      </motion.div>
    );
  }

  return (
    <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 400, damping: 15 }}>
      <Icon size={size} className={config.color} />
    </motion.div>
  );
}

export function StatusBadge({ status }: { status: AnyStatus }) {
  const config = statusConfig[status] ?? fallback;

  return (
    <motion.span
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${config.color} ${config.bgColor} border border-current/10`}
    >
      <StatusIcon status={status} size={12} />
      {config.label}
    </motion.span>
  );
}

export function StatusDot({ status }: { status: AnyStatus }) {
  const config = statusConfig[status] ?? fallback;

  return (
    <span className="relative flex h-2.5 w-2.5">
      {status === "RUNNING" && (
        <motion.span
          className={`absolute inline-flex h-full w-full rounded-full ${config.color.replace("text-", "bg-")} opacity-75`}
          animate={{ scale: [1, 1.8], opacity: [0.75, 0] }}
          transition={{ duration: 1.5, repeat: Infinity, ease: "easeOut" }}
        />
      )}
      <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${config.color.replace("text-", "bg-")}`} />
    </span>
  );
}
