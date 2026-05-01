import { StreamingIndicator } from "./streaming-indicator";
import { User, Sparkles } from "lucide-react";

interface MessageBlockProps {
  role: "user" | "assistant";
  content: string;
  sql?: string;
  confidence?: number;
  tokens?: { tokens_prompt: number; tokens_completion: number; tokens_total: number };
  isStreaming?: boolean;
}

export { MessageBlock };
export { MessageBlock as MessageBubble };

function MessageBlock({
  role,
  content,
  sql,
  confidence,
  tokens,
  isStreaming,
}: MessageBlockProps) {
  const isUser = role === "user";

  return (
    <div className="animate-fade-in py-4">
      <div className="flex gap-3">
        {/* Avatar */}
        <div className={`flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center mt-0.5 ${
          isUser
            ? "bg-foreground/10"
            : "bg-primary/10"
        }`}>
          {isUser ? (
            <User size={14} className="text-foreground/70" />
          ) : (
            <Sparkles size={14} className="text-primary" />
          )}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <p className="text-xs font-medium text-muted mb-1.5">
            {isUser ? "You" : "BluPl Insight"}
          </p>
          <div className="text-sm text-foreground leading-relaxed whitespace-pre-wrap">
            {content}
            {isStreaming && <StreamingIndicator />}
          </div>

          {/* SQL details */}
          {sql && (
            <details className="mt-3 group">
              <summary className="cursor-pointer text-xs text-muted hover:text-foreground transition-colors inline-flex items-center gap-1">
                <span className="group-open:hidden">Show SQL query</span>
                <span className="hidden group-open:inline">Hide SQL query</span>
              </summary>
              <pre className="mt-2 p-3 bg-code-bg rounded-lg overflow-x-auto text-xs font-mono text-foreground/80 border border-border">
                {sql}
              </pre>
            </details>
          )}

          {/* Metadata */}
          {(confidence !== undefined || tokens) && (
            <div className="mt-2 flex gap-3 text-xs text-muted">
              {confidence !== undefined && (
                <span className="inline-flex items-center gap-1">
                  <span className={`w-1.5 h-1.5 rounded-full ${
                    confidence >= 0.8 ? "bg-green-500" : confidence >= 0.5 ? "bg-yellow-500" : "bg-red-400"
                  }`} />
                  {(confidence * 100).toFixed(0)}% confidence
                </span>
              )}
              {tokens && (
                <span>{tokens.tokens_total.toLocaleString()} tokens</span>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
