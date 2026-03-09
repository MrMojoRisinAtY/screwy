"use client";

import { motion } from "motion/react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
} from "recharts";
import type { BuildMetric } from "@/lib/sd-mock-api";

interface MetricsPanelProps {
  metrics: BuildMetric[];
  pipelineName: string;
}

export function MetricsPanel({ metrics, pipelineName }: MetricsPanelProps) {
  if (!metrics.length) return null;

  const durationData = metrics.map((m, i) => ({
    name: `#${i + 1}`,
    duration: Math.round(m.duration / 60 * 10) / 10, // minutes
    status: m.status,
    timestamp: new Date(m.timestamp).toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    }),
  }));

  const successRate = Math.round(
    (metrics.filter((m) => m.status === "SUCCESS").length / metrics.length) * 100
  );

  const avgDuration = Math.round(
    metrics.reduce((acc, m) => acc + m.duration, 0) / metrics.length
  );

  const p95Duration = Math.round(
    [...metrics].sort((a, b) => a.duration - b.duration)[
      Math.floor(metrics.length * 0.95)
    ]?.duration ?? 0
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-xl bg-zinc-900/60 border border-zinc-800/50 p-4"
      onClick={(e) => e.stopPropagation()}
    >
      <h3 className="text-xs font-medium text-zinc-500 uppercase tracking-wider mb-4">
        Build Metrics — {pipelineName}
      </h3>

      {/* Summary stats */}
      <div className="grid grid-cols-3 gap-3 mb-4">
        <div className="bg-zinc-800/50 rounded-lg p-2.5 text-center">
          <p className={`text-xl font-bold font-mono ${successRate >= 90 ? "text-emerald-400" : successRate >= 70 ? "text-yellow-400" : "text-red-400"}`}>
            {successRate}%
          </p>
          <p className="text-xs text-zinc-500 mt-0.5">Pass Rate</p>
        </div>
        <div className="bg-zinc-800/50 rounded-lg p-2.5 text-center">
          <p className="text-xl font-bold text-zinc-200 font-mono">
            {Math.round(avgDuration / 60)}m
          </p>
          <p className="text-xs text-zinc-500 mt-0.5">Avg Duration</p>
        </div>
        <div className="bg-zinc-800/50 rounded-lg p-2.5 text-center">
          <p className="text-xl font-bold text-zinc-200 font-mono">
            {Math.round(p95Duration / 60)}m
          </p>
          <p className="text-xs text-zinc-500 mt-0.5">p95 Duration</p>
        </div>
      </div>

      {/* Duration trend chart */}
      <div className="mb-4">
        <p className="text-xs text-zinc-500 mb-2">Duration Trend (minutes)</p>
        <div className="h-32">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={durationData}>
              <defs>
                <linearGradient id="durationGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#60a5fa" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#60a5fa" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis
                dataKey="name"
                tick={{ fontSize: 10, fill: "#71717a" }}
                axisLine={{ stroke: "#27272a" }}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 10, fill: "#71717a" }}
                axisLine={false}
                tickLine={false}
                width={30}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#18181b",
                  border: "1px solid #27272a",
                  borderRadius: "8px",
                  fontSize: "12px",
                  color: "#e4e4e7",
                }}
                formatter={(value) => [`${value}m`, "Duration"]}
              />
              <Area
                type="monotone"
                dataKey="duration"
                stroke="#60a5fa"
                strokeWidth={2}
                fill="url(#durationGradient)"
                dot={false}
                activeDot={{ r: 4, fill: "#60a5fa" }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Status bar chart */}
      <div>
        <p className="text-xs text-zinc-500 mb-2">Build Results</p>
        <div className="h-20">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={durationData} barSize={8}>
              <XAxis dataKey="name" tick={false} axisLine={false} />
              <Bar dataKey="duration" radius={[2, 2, 0, 0]}>
                {durationData.map((entry, i) => (
                  <Cell
                    key={i}
                    fill={
                      entry.status === "SUCCESS"
                        ? "#34d399"
                        : entry.status === "FAILURE"
                        ? "#f87171"
                        : "#60a5fa"
                    }
                    fillOpacity={0.7}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </motion.div>
  );
}
