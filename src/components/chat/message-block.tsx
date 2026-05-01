"use client";

import { Sparkles } from "lucide-react";
import type { Message } from "@/hooks/use-chat-stream";
import { MarkdownRenderer } from "./markdown-renderer";
import { ReasoningBlock } from "./reasoning-block";
import { DataTable } from "./data-table";
import { MessageActions } from "./message-actions";
import { StreamingIndicator } from "../streaming-indicator";

export function MessageBlock({ message }: { message: Message }) {
  const isUser = message.role === "user";

  if (isUser) {
    return (
      <div className="animate-fade-in py-4 group flex justify-end">
        <div className="max-w-[85%] sm:max-w-[75%]">
          <div className="bg-user-message text-foreground px-4 py-2.5 rounded-2xl rounded-br-sm border border-border/50 shadow-sm">
            <div className="text-sm leading-relaxed whitespace-pre-wrap">
              {message.content}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-fade-in py-6 group">
      <div className="flex gap-4">
        {/* Avatar */}
        <div className="flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center mt-1 bg-primary/10 border border-primary/20">
          <Sparkles size={16} className="text-primary" />
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="bg-assistant-message text-foreground px-5 py-4 rounded-2xl rounded-tl-sm border border-border shadow-sm">
            <p className="text-[10px] uppercase tracking-wider font-bold text-muted-foreground mb-2">BluPl Insight</p>

            {/* Reasoning / Thinking block */}
            {(message.reasoning.length > 0 || message.reasoningText) && (
              <ReasoningBlock
                steps={message.reasoning}
                text={message.reasoningText}
                isReasoning={!!message.isReasoning}
              />
            )}

            {/* Main content - rendered as markdown */}
            {message.content && (
              <div className="prose-wrapper">
                <MarkdownRenderer content={message.content} />
              </div>
            )}

            {/* Streaming cursor */}
            {message.isStreaming && !message.isReasoning && (
              <StreamingIndicator />
            )}

            {/* Data table from query results */}
            {message.data && (
              <div className="mt-4">
                <DataTable data={message.data} />
              </div>
            )}

            {/* SQL details */}
            {message.sql && !message.isStreaming && (
              <details className="mt-4 group/sql border-t border-border pt-3">
                <summary className="cursor-pointer text-xs text-muted hover:text-primary transition-colors inline-flex items-center gap-1 font-medium">
                  <span className="group-open/sql:hidden">View Generated SQL</span>
                  <span className="hidden group-open/sql:inline">Hide SQL</span>
                </summary>
                <pre className="mt-3 p-3 bg-code-bg rounded-lg overflow-x-auto text-xs font-mono text-foreground border border-border/50">
                  {message.sql}
                </pre>
              </details>
            )}

            {/* Metadata */}
            {!message.isStreaming &&
              (message.confidence !== undefined || message.tokens) && (
                <div className="mt-4 flex items-center gap-4 text-[11px] text-muted-foreground border-t border-border/50 pt-3">
                  {message.confidence !== undefined && (
                    <span className="inline-flex items-center gap-1.5 py-0.5 px-2 rounded-full bg-background border border-border/50">
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          message.confidence >= 0.8
                            ? "bg-green-500"
                            : message.confidence >= 0.5
                              ? "bg-yellow-500"
                              : "bg-red-400"
                        }`}
                      />
                      {(message.confidence * 100).toFixed(0)}% confidence
                    </span>
                  )}
                  {message.tokens && (
                    <span className="opacity-70">
                      {message.tokens.tokens_total.toLocaleString()} tokens
                    </span>
                  )}
                </div>
              )}
          </div>

          {/* Copy action outside bubble */}
          {!message.isStreaming && message.content && (
            <div className="mt-2 ml-1">
              <MessageActions content={message.content} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
