"use client";

import { useState, useCallback, useEffect } from "react";
import type { Message } from "./use-chat-stream";

export interface Conversation {
  id: string;
  title: string;
  messages: Message[];
  createdAt: number;
  updatedAt: number;
}

const STORAGE_KEY = "blupl-conversations";
const MAX_CONVERSATIONS = 50;

function loadConversations(): Conversation[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as Conversation[];
  } catch {
    return [];
  }
}

function saveConversations(conversations: Conversation[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(conversations));
}

function deriveTitle(messages: Message[]): string {
  const firstUser = messages.find((m) => m.role === "user");
  if (!firstUser) return "New chat";
  const text = firstUser.content.slice(0, 60);
  return text.length < firstUser.content.length ? text + "..." : text;
}

export function useLocalConversations() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);

  // Hydrate from localStorage after mount (server-safe)
  useEffect(() => {
    const loaded = loadConversations();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (loaded.length > 0) setConversations(loaded);
  }, []);

  const saveConversation = useCallback(
    (id: string, messages: Message[]) => {
      if (messages.length === 0) return;

      setConversations((prev) => {
        const existing = prev.find((c) => c.id === id);
        let updated: Conversation[];

        if (existing) {
          updated = prev.map((c) =>
            c.id === id
              ? {
                  ...c,
                  messages,
                  title: deriveTitle(messages),
                  updatedAt: Date.now(),
                }
              : c
          );
        } else {
          const newConv: Conversation = {
            id,
            title: deriveTitle(messages),
            messages,
            createdAt: Date.now(),
            updatedAt: Date.now(),
          };
          updated = [newConv, ...prev];
        }

        // Sort by updatedAt descending, cap at MAX
        updated.sort((a, b) => b.updatedAt - a.updatedAt);
        updated = updated.slice(0, MAX_CONVERSATIONS);

        saveConversations(updated);
        return updated;
      });
    },
    []
  );

  const deleteConversation = useCallback((id: string) => {
    setConversations((prev) => {
      const updated = prev.filter((c) => c.id !== id);
      saveConversations(updated);
      return updated;
    });
  }, []);

  const getConversation = useCallback(
    (id: string): Conversation | undefined => {
      return conversations.find((c) => c.id === id);
    },
    [conversations]
  );

  const startNewConversation = useCallback((): string => {
    const id = crypto.randomUUID();
    setActiveId(id);
    return id;
  }, []);

  return {
    conversations,
    activeId,
    setActiveId,
    saveConversation,
    deleteConversation,
    getConversation,
    startNewConversation,
  };
}
