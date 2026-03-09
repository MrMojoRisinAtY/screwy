"use client";

import { useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { useSDStore, type Notification } from "@/lib/sd-store";
import { CheckCircle2, XCircle, Info, AlertTriangle, X } from "lucide-react";

const ICON_MAP = {
  success: CheckCircle2,
  error: XCircle,
  info: Info,
  warning: AlertTriangle,
};

const COLOR_MAP = {
  success: "border-emerald-500/30 bg-emerald-500/10",
  error: "border-red-500/30 bg-red-500/10",
  info: "border-blue-500/30 bg-blue-500/10",
  warning: "border-yellow-500/30 bg-yellow-500/10",
};

const TEXT_MAP = {
  success: "text-emerald-400",
  error: "text-red-400",
  info: "text-blue-400",
  warning: "text-yellow-400",
};

function Toast({ notification }: { notification: Notification }) {
  const { dismissNotification } = useSDStore();
  const Icon = ICON_MAP[notification.type];

  useEffect(() => {
    if (notification.autoDismiss) {
      const timer = setTimeout(() => {
        dismissNotification(notification.id);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [notification.id, notification.autoDismiss, dismissNotification]);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: 100, scale: 0.9 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, x: 100, scale: 0.9 }}
      transition={{ type: "spring", stiffness: 400, damping: 30 }}
      className={`relative flex items-start gap-3 p-3 rounded-lg border ${COLOR_MAP[notification.type]} backdrop-blur-sm shadow-lg max-w-sm`}
    >
      <Icon size={16} className={`${TEXT_MAP[notification.type]} shrink-0 mt-0.5`} />
      <div className="flex-1 min-w-0">
        <p className={`text-sm font-medium ${TEXT_MAP[notification.type]}`}>
          {notification.title}
        </p>
        <p className="text-xs text-zinc-400 mt-0.5 truncate">{notification.message}</p>
      </div>
      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => dismissNotification(notification.id)}
        className="text-zinc-500 hover:text-zinc-300 shrink-0"
      >
        <X size={14} />
      </motion.button>

      {/* Auto-dismiss progress bar */}
      {notification.autoDismiss && (
        <motion.div
          className={`absolute bottom-0 left-0 h-0.5 rounded-b-lg ${TEXT_MAP[notification.type].replace("text-", "bg-")}`}
          initial={{ width: "100%" }}
          animate={{ width: "0%" }}
          transition={{ duration: 5, ease: "linear" }}
        />
      )}
    </motion.div>
  );
}

export function NotificationStack() {
  const { notifications } = useSDStore();

  return (
    <div className="fixed top-20 right-4 z-50 flex flex-col gap-2">
      <AnimatePresence mode="popLayout">
        {notifications.slice(0, 5).map((n) => (
          <Toast key={n.id} notification={n} />
        ))}
      </AnimatePresence>
    </div>
  );
}
