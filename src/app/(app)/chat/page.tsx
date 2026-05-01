"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { ArrowUp, ChevronDown } from "lucide-react";
import { MessageBlock } from "@/components/chat/message-block";
import { StopButton } from "@/components/chat/stop-button";
import { useChatStream } from "@/hooks/use-chat-stream";
import { useLocalConversations } from "@/hooks/use-local-conversations";

const SUGGESTIONS = [
  "Gap Lists (for corrective actions)",
  "DIS missing in Blue Planet (Count by DIS Owner)",
  "DIS & BP missing in CMDB (Count by BP Management Domain)",
  "DIS Duplicate Counts (Hostname & IP)",
  "DIS assets missing IP address (by Owner)",
  "DIS vs BPI Status Discrepancy (Matched by IP Address)",
];

export default function ChatPage() {
  const [input, setInput] = useState("");
  const [conversationId, setConversationId] = useState<string>(
    () => crypto.randomUUID()
  );
  const [showScrollBtn, setShowScrollBtn] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const { saveConversation, getConversation, setActiveId } =
    useLocalConversations();

  const { messages, isStreaming, sendMessage, stopGeneration, setInitialMessages, clearMessages } =
    useChatStream({
      onFinish: (msgs) => {
        saveConversation(conversationId, msgs);
      },
    });

  // Hydrate from hash after mount + subscribe to hash changes
  useEffect(() => {
    const hash = window.location.hash.slice(1);
    if (hash) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setConversationId(hash);
      const conv = getConversation(hash);
      if (conv) {
        setActiveId(hash);
        setInitialMessages(conv.messages);
      }
    }

    const handleHashChange = () => {
      const newHash = window.location.hash.slice(1);
      if (newHash) {
        const conv = getConversation(newHash);
        if (conv) {
          setConversationId(newHash);
          setActiveId(newHash);
          setInitialMessages(conv.messages);
        }
      } else {
        const newId = crypto.randomUUID();
        setConversationId(newId);
        setActiveId(newId);
        clearMessages();
      }
    };

    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (!showScrollBtn) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, showScrollBtn]);

  // Track scroll position for scroll-to-bottom button
  const handleScroll = useCallback(() => {
    const container = scrollContainerRef.current;
    if (!container) return;
    const { scrollTop, scrollHeight, clientHeight } = container;
    const isNearBottom = scrollHeight - scrollTop - clientHeight < 100;
    setShowScrollBtn(!isNearBottom);
  }, []);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height =
        Math.min(textareaRef.current.scrollHeight, 200) + "px";
    }
  }, [input]);

  // Escape key to stop generation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isStreaming) {
        stopGeneration();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isStreaming, stopGeneration]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isStreaming) return;

    const prompt = input.trim();
    setInput("");
    if (textareaRef.current) textareaRef.current.style.height = "auto";

    if (messages.length === 0) {
      window.history.replaceState(null, "", `#${conversationId}`);
    }

    await sendMessage(prompt);
  };

  const handleSuggestionClick = (suggestion: string) => {
    if (isStreaming) return;
    setInput("");
    if (messages.length === 0) {
      window.history.replaceState(null, "", `#${conversationId}`);
    }
    sendMessage(suggestion);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    setShowScrollBtn(false);
  };

  return (
    <div className="flex flex-col h-full">
      {/* Messages area */}
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto relative"
      >
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center px-4">
            <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mb-5">
              <span className="text-primary text-xl font-semibold">B</span>
            </div>
            <h2 className="text-2xl font-semibold text-foreground mb-2">
              How can I help you today?
            </h2>
            <p className="text-muted text-sm max-w-md leading-relaxed mb-8">
              Ask questions about your imported network data. I&apos;ll generate
              SQL queries and provide insights.
            </p>

            {/* Suggestion chips */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-w-lg w-full">
              {SUGGESTIONS.map((suggestion) => (
                <button
                  key={suggestion}
                  onClick={() => handleSuggestionClick(suggestion)}
                  className="px-4 py-3 rounded-xl border border-border text-sm text-left text-foreground hover:bg-sidebar-hover transition-colors"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="max-w-3xl mx-auto px-4 py-6">
            {messages.map((msg) => (
              <MessageBlock key={msg.id} message={msg} />
            ))}
            <div ref={messagesEndRef} />
          </div>
        )}

        {/* Scroll to bottom button */}
        {showScrollBtn && messages.length > 0 && (
          <button
            onClick={scrollToBottom}
            className="fixed bottom-28 left-1/2 -translate-x-1/2 z-10 p-2 rounded-full bg-background border border-border shadow-md hover:bg-sidebar-hover transition-colors"
          >
            <ChevronDown size={18} className="text-foreground" />
          </button>
        )}
      </div>

      {/* Stop button */}
      {isStreaming && (
        <div className="flex justify-center py-2">
          <StopButton onClick={stopGeneration} />
        </div>
      )}

      {/* Input area */}
      <div className="border-t border-border bg-background">
        <form onSubmit={handleSubmit} className="max-w-3xl mx-auto px-4 py-3">
          <div className="relative flex items-end rounded-2xl border border-input-border bg-input-bg shadow-sm focus-within:border-primary/50 focus-within:ring-1 focus-within:ring-primary/20 transition-all">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              rows={1}
              className="flex-1 resize-none px-4 py-3 pr-12 bg-transparent text-foreground placeholder:text-muted-foreground focus:outline-none text-sm leading-relaxed"
              placeholder="Message BluPl Insight..."
              disabled={isStreaming}
            />
            <button
              type="submit"
              disabled={isStreaming || !input.trim()}
              className="absolute right-2 bottom-2 p-1.5 rounded-lg bg-primary text-primary-foreground hover:bg-primary-hover transition-colors disabled:opacity-30 disabled:hover:bg-primary"
            >
              <ArrowUp size={16} strokeWidth={2.5} />
            </button>
          </div>
          <p className="text-[11px] text-muted-foreground text-center mt-2">
            BluPl Insight can make mistakes. Verify important information.
          </p>
        </form>
      </div>
    </div>
  );
}
