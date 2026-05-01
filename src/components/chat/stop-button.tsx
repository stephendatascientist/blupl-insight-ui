"use client";

import { Square } from "lucide-react";

export function StopButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-2 px-4 py-2 rounded-full border border-border bg-background hover:bg-code-bg text-sm text-foreground shadow-sm transition-colors"
    >
      <Square size={14} className="fill-current" />
      Stop generating
    </button>
  );
}
