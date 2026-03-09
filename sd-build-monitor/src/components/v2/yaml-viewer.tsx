"use client";

import { motion, AnimatePresence } from "motion/react";
import { X, FileCode2, Copy, Check, ChevronRight } from "lucide-react";
import { useState, useMemo } from "react";

interface YamlViewerProps {
  yaml: string;
  pipelineName: string;
  isOpen: boolean;
  onClose: () => void;
}

interface YamlToken {
  type: "key" | "value" | "string" | "comment" | "anchor" | "indent" | "dash" | "section" | "secret" | "annotation";
  text: string;
}

function tokenizeLine(line: string): YamlToken[] {
  const tokens: YamlToken[] = [];
  const trimmed = line.trimStart();
  const indent = line.length - trimmed.length;

  if (indent > 0) {
    tokens.push({ type: "indent", text: " ".repeat(indent) });
  }

  // Comment
  if (trimmed.startsWith("#")) {
    tokens.push({ type: "comment", text: trimmed });
    return tokens;
  }

  // Empty line
  if (trimmed === "") return tokens;

  // Dash list item
  if (trimmed.startsWith("- ")) {
    tokens.push({ type: "dash", text: "- " });
    const rest = trimmed.slice(2);

    // Check for key: value in list item
    const kvMatch = rest.match(/^(\S+?):\s+(.+)$/);
    if (kvMatch) {
      tokens.push({ type: "key", text: kvMatch[1] });
      tokens.push({ type: "indent", text: ": " });
      tokens.push({ type: "string", text: kvMatch[2] });
    } else {
      // Check if it's a secret name
      if (line.includes("secrets") || /^[A-Z_]+$/.test(rest)) {
        tokens.push({ type: "secret", text: rest });
      } else {
        tokens.push({ type: "value", text: rest });
      }
    }
    return tokens;
  }

  // Key: value
  const kvMatch = trimmed.match(/^(\S+?):\s*(.*)$/);
  if (kvMatch) {
    const key = kvMatch[1];
    const value = kvMatch[2];

    // Section headers (top-level keys)
    if (indent === 0 && !value) {
      tokens.push({ type: "section", text: key + ":" });
      return tokens;
    }

    // Annotation keys
    if (key.includes("screwdriver.cd/") || key.includes("/")) {
      tokens.push({ type: "annotation", text: key });
    } else {
      tokens.push({ type: "key", text: key });
    }
    tokens.push({ type: "indent", text: ":" });

    if (value) {
      tokens.push({ type: "indent", text: " " });
      // Detect special values
      if (value.startsWith("[") || value.startsWith("{")) {
        tokens.push({ type: "value", text: value });
      } else if (value.startsWith("\"") || value.startsWith("'")) {
        tokens.push({ type: "string", text: value });
      } else if (value === "true" || value === "false") {
        tokens.push({ type: "anchor", text: value });
      } else if (/^\d+$/.test(value)) {
        tokens.push({ type: "anchor", text: value });
      } else if (value.includes("~")) {
        tokens.push({ type: "annotation", text: value });
      } else {
        tokens.push({ type: "string", text: value });
      }
    }
    return tokens;
  }

  // Fallback
  tokens.push({ type: "value", text: trimmed });
  return tokens;
}

const TOKEN_COLORS: Record<YamlToken["type"], string> = {
  key: "text-blue-400",
  value: "text-zinc-300",
  string: "text-emerald-400",
  comment: "text-zinc-600 italic",
  anchor: "text-orange-400",
  indent: "text-zinc-600",
  dash: "text-zinc-500",
  section: "text-cyan-400 font-semibold",
  secret: "text-yellow-400",
  annotation: "text-purple-400",
};

function CollapsibleSection({ title, children, defaultOpen = true }: { title: string; children: React.ReactNode; defaultOpen?: boolean }) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-1.5 py-1 text-xs text-zinc-500 hover:text-zinc-300 transition-colors"
      >
        <motion.div
          animate={{ rotate: isOpen ? 90 : 0 }}
          transition={{ type: "spring", stiffness: 400, damping: 25 }}
        >
          <ChevronRight size={12} />
        </motion.div>
        <span className="uppercase tracking-wider font-medium">{title}</span>
      </button>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className="overflow-hidden"
          >
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function YamlViewer({ yaml, pipelineName, isOpen, onClose }: YamlViewerProps) {
  const [copied, setCopied] = useState(false);

  const lines = useMemo(() => yaml.split("\n"), [yaml]);

  // Group lines by top-level sections
  const sections = useMemo(() => {
    const result: { name: string; lines: { num: number; text: string }[] }[] = [];
    let current: { name: string; lines: { num: number; text: string }[] } | null = null;

    lines.forEach((line, i) => {
      const trimmed = line.trimStart();
      const indent = line.length - trimmed.length;

      if (indent === 0 && trimmed.endsWith(":") && !trimmed.startsWith("-") && !trimmed.startsWith("#")) {
        if (current) result.push(current);
        current = { name: trimmed.slice(0, -1), lines: [{ num: i + 1, text: line }] };
      } else {
        if (current) {
          current.lines.push({ num: i + 1, text: line });
        } else {
          current = { name: "config", lines: [{ num: i + 1, text: line }] };
        }
      }
    });
    if (current) result.push(current);
    return result;
  }, [lines]);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(yaml);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50"
            onClick={onClose}
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 30 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 30 }}
            transition={{ type: "spring", stiffness: 400, damping: 30 }}
            className="fixed top-[5%] left-1/2 -translate-x-1/2 z-50
              w-full max-w-2xl max-h-[90vh] bg-zinc-900 border border-zinc-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-3 border-b border-zinc-800 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-cyan-500/10 border border-cyan-500/20">
                  <FileCode2 size={16} className="text-cyan-400" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-zinc-100">screwdriver.yaml</h2>
                  <p className="text-xs text-zinc-500">{pipelineName}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={handleCopy}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                    copied
                      ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                      : "bg-zinc-800 border-zinc-700 text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  {copied ? <Check size={12} /> : <Copy size={12} />}
                  {copied ? "Copied" : "Copy"}
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={onClose}
                  className="p-1.5 rounded-lg hover:bg-zinc-800 text-zinc-400 transition-colors"
                >
                  <X size={16} />
                </motion.button>
              </div>
            </div>

            {/* YAML Content */}
            <div className="flex-1 overflow-y-auto p-4">
              <div className="space-y-1">
                {sections.map((section, si) => (
                  <CollapsibleSection
                    key={si}
                    title={section.name}
                    defaultOpen={section.name === "jobs" || sections.length <= 3}
                  >
                    <div className="font-mono text-xs leading-relaxed ml-1 border-l border-zinc-800 pl-3 mb-3">
                      {section.lines.map(({ num, text }, li) => {
                        const tokens = tokenizeLine(text);
                        return (
                          <motion.div
                            key={num}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ delay: li * 0.008 }}
                            className="flex hover:bg-white/[0.02] rounded-sm -ml-1 pl-1"
                          >
                            <span className="text-zinc-700 select-none w-7 text-right mr-4 shrink-0">
                              {num}
                            </span>
                            <span className="flex-1 whitespace-pre">
                              {tokens.map((token, ti) => (
                                <span key={ti} className={TOKEN_COLORS[token.type]}>
                                  {token.text}
                                </span>
                              ))}
                            </span>
                          </motion.div>
                        );
                      })}
                    </div>
                  </CollapsibleSection>
                ))}
              </div>
            </div>

            {/* Footer */}
            <div className="px-5 py-2.5 border-t border-zinc-800 flex items-center justify-between text-xs text-zinc-600 shrink-0">
              <span>{lines.length} lines</span>
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-blue-400 inline-block" /> keys
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" /> values
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-purple-400 inline-block" /> annotations
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-yellow-400 inline-block" /> secrets
                </span>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
