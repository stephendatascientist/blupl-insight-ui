"use client";

import { useState, useRef, useCallback } from "react";

export interface ReasoningStep {
  step: string;
  message: string;
  completed: boolean;
}

export interface MessageData {
  columns: string[];
  rows: Record<string, unknown>[];
  total_rows: number;
}

export interface TokenUsage {
  tokens_prompt: number;
  tokens_completion: number;
  tokens_total: number;
}

export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  reasoning: ReasoningStep[];
  reasoningText?: string;
  sql?: string;
  confidence?: number;
  tokens?: TokenUsage;
  data?: MessageData;
  isStreaming?: boolean;
  isReasoning?: boolean;
  error?: string;
}

interface UseChatStreamOptions {
  onFinish?: (messages: Message[]) => void;
}

export function useChatStream(options?: UseChatStreamOptions) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const sendMessage = useCallback(
    async (prompt: string) => {
      if (!prompt.trim() || isStreaming) return;

      const userMsg: Message = {
        id: crypto.randomUUID(),
        role: "user",
        content: prompt.trim(),
        reasoning: [],
      };

      const assistantMsg: Message = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: "",
        reasoning: [],
        isStreaming: true,
        isReasoning: true,
      };

      setMessages((prev) => [...prev, userMsg, assistantMsg]);
      setIsStreaming(true);

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const token = localStorage.getItem("token");
        const res = await fetch("/api/v1/chat/stream", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ prompt: prompt.trim() }),
          signal: controller.signal,
        });

        if (!res.ok) {
          throw new Error(`Request failed: ${res.status}`);
        }

        const reader = res.body!.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const events = buffer.split("\n\n");
          buffer = events.pop() || "";

          for (const event of events) {
            const lines = event.split("\n");
            const eventLine = lines.find((l) => l.startsWith("event: "));
            const dataLine = lines.find((l) => l.startsWith("data: "));

            if (!dataLine) continue;

            const eventType = eventLine?.slice(7);
            let data: Record<string, unknown>;
            try {
              data = JSON.parse(dataLine.slice(6));
            } catch {
              continue;
            }

            switch (eventType) {
              case "status":
                setMessages((prev) => {
                  const updated = [...prev];
                  const last = updated[updated.length - 1];
                  // Mark previous step as completed
                  const reasoning = last.reasoning.map((r) => ({
                    ...r,
                    completed: true,
                  }));
                  // Add new step
                  reasoning.push({
                    step: data.step as string,
                    message: data.message as string,
                    completed: false,
                  });
                  updated[updated.length - 1] = {
                    ...last,
                    reasoning,
                    isReasoning: true,
                  };
                  return updated;
                });
                break;
              case "reasoning":
                if (data.text) {
                  setMessages((prev) => {
                    const updated = [...prev];
                    const last = updated[updated.length - 1];
                    updated[updated.length - 1] = {
                      ...last,
                      reasoningText: (last.reasoningText || "") + (data.text as string),
                      isReasoning: true,
                    };
                    return updated;
                  });
                }
                break;

              case "content":
                if (data.text) {
                  setMessages((prev) => {
                    const updated = [...prev];
                    const last = updated[updated.length - 1];
                    // Mark all reasoning steps as completed when content starts
                    const reasoning = last.reasoning.map((r) => ({
                      ...r,
                      completed: true,
                    }));
                    updated[updated.length - 1] = {
                      ...last,
                      content: last.content + (data.text as string),
                      reasoning,
                      isReasoning: false,
                    };
                    return updated;
                  });
                }
                break;

              case "sql":
                setMessages((prev) => {
                  const updated = [...prev];
                  const last = updated[updated.length - 1];
                  updated[updated.length - 1] = {
                    ...last,
                    sql: data.query as string,
                  };
                  return updated;
                });
                break;

              case "confidence":
                setMessages((prev) => {
                  const updated = [...prev];
                  const last = updated[updated.length - 1];
                  updated[updated.length - 1] = {
                    ...last,
                    confidence: data.score as number,
                  };
                  return updated;
                });
                break;

              case "data":
                setMessages((prev) => {
                  const updated = [...prev];
                  const last = updated[updated.length - 1];
                  updated[updated.length - 1] = {
                    ...last,
                    data: {
                      columns: data.columns as string[],
                      rows: data.rows as Record<string, unknown>[],
                      total_rows: data.total_rows as number,
                    },
                  };
                  return updated;
                });
                break;

              case "error":
                setMessages((prev) => {
                  const updated = [...prev];
                  const last = updated[updated.length - 1];
                  updated[updated.length - 1] = {
                    ...last,
                    content:
                      last.content || `Error: ${data.message as string}`,
                    error: data.message as string,
                    isStreaming: false,
                    isReasoning: false,
                  };
                  return updated;
                });
                break;

              case "done": {
                const sql =
                  (data.sql_query as string | undefined) || undefined;
                const confidence =
                  (data.confidence as number | undefined) ?? undefined;
                const tokenUsage = data.token_usage as TokenUsage | undefined;

                setMessages((prev) => {
                  const updated = [...prev];
                  const last = updated[updated.length - 1];
                  const reasoning = last.reasoning.map((r) => ({
                    ...r,
                    completed: true,
                  }));
                  updated[updated.length - 1] = {
                    ...last,
                    isStreaming: false,
                    isReasoning: false,
                    reasoning,
                    sql: last.sql || sql,
                    confidence: last.confidence ?? confidence,
                    tokens: tokenUsage || last.tokens,
                  };
                  return updated;
                });
                break;
              }
            }
          }
        }

        // Final cleanup — ensure streaming is marked off
        setMessages((prev) => {
          const updated = [...prev];
          const last = updated[updated.length - 1];
          if (last?.isStreaming) {
            const reasoning = last.reasoning.map((r) => ({
              ...r,
              completed: true,
            }));
            updated[updated.length - 1] = {
              ...last,
              isStreaming: false,
              isReasoning: false,
              reasoning,
            };
          }
          options?.onFinish?.(updated);
          return updated;
        });
      } catch (err) {
        if ((err as Error).name === "AbortError") {
          // User stopped generation
          setMessages((prev) => {
            const updated = [...prev];
            const last = updated[updated.length - 1];
            if (last?.role === "assistant") {
              const reasoning = last.reasoning.map((r) => ({
                ...r,
                completed: true,
              }));
              updated[updated.length - 1] = {
                ...last,
                content: last.content || "(Generation stopped)",
                isStreaming: false,
                isReasoning: false,
                reasoning,
              };
            }
            options?.onFinish?.(updated);
            return updated;
          });
        } else {
          setMessages((prev) => {
            const updated = [...prev];
            const last = updated[updated.length - 1];
            if (last?.role === "assistant") {
              updated[updated.length - 1] = {
                ...last,
                content:
                  last.content ||
                  `Error: ${err instanceof Error ? err.message : "Stream failed"}`,
                isStreaming: false,
                isReasoning: false,
                error:
                  err instanceof Error ? err.message : "Stream failed",
              };
            }
            options?.onFinish?.(updated);
            return updated;
          });
        }
      } finally {
        setIsStreaming(false);
        abortRef.current = null;
      }
    },
    [isStreaming, options]
  );

  const stopGeneration = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  const setInitialMessages = useCallback((msgs: Message[]) => {
    setMessages(msgs);
  }, []);

  const clearMessages = useCallback(() => {
    setMessages([]);
  }, []);

  return {
    messages,
    isStreaming,
    sendMessage,
    stopGeneration,
    setInitialMessages,
    clearMessages,
  };
}
