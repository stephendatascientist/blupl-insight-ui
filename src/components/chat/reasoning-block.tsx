"use client";

import { useState, useEffect } from "react";
import { ChevronDown, Check, Loader2 } from "lucide-react";
import type { ReasoningStep } from "@/hooks/use-chat-stream";

interface ReasoningBlockProps {
  steps: ReasoningStep[];
  text?: string;
  isReasoning: boolean;
}

export function ReasoningBlock({ steps, text, isReasoning }: ReasoningBlockProps) {
  const [isOpen, setIsOpen] = useState(true);

  // Auto-collapse when reasoning is done and content starts
  useEffect(() => {
    if (!isReasoning && (steps.length > 0 || text)) {
      const timer = setTimeout(() => setIsOpen(false), 600);
      return () => clearTimeout(timer);
    }
  }, [isReasoning, steps.length, text]);

  if (steps.length === 0 && !text) return null;

  const completedCount = steps.filter((s) => s.completed).length;
  const label = isReasoning
    ? `Thinking...`
    : text
      ? `Thought process`
      : `Thought for ${completedCount} step${completedCount !== 1 ? "s" : ""}`;

  return (
    <div className="mb-3">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-1.5 text-xs text-muted hover:text-foreground transition-colors group"
      >
        <ChevronDown
          size={14}
          className={`transition-transform duration-200 ${isOpen ? "" : "-rotate-90"}`}
        />
        <span className="font-medium">{label}</span>
        {isReasoning && (
          <Loader2 size={12} className="animate-spin text-primary" />
        )}
      </button>

      <div
        className={`reasoning-collapse ${isOpen ? "reasoning-open" : "reasoning-closed"}`}
      >
        <div className="mt-2 ml-2 pl-3 border-l-2 border-border space-y-1.5">
          {text ? (
            <div className="text-xs text-muted whitespace-pre-wrap leading-relaxed opacity-80">
              {text}
            </div>
          ) : (
            steps.map((step, i) => (
              <div key={i} className="flex items-center gap-2 text-xs text-muted">
                {step.completed ? (
                  <Check size={11} className="text-green-500 flex-shrink-0" />
                ) : (
                  <Loader2 size={11} className="animate-spin text-primary flex-shrink-0" />
                )}
                <span>{step.message}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
