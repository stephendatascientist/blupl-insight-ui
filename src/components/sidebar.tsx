"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  MessageSquare,
  Upload,
  LayoutDashboard,
  BarChart3,
  Database,
  Plus,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface ConversationItem {
  id: string;
  title: string;
  updatedAt: number;
}

const STORAGE_KEY = "blupl-conversations";

function loadConversationList(): ConversationItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const convs = JSON.parse(raw) as ConversationItem[];
    return convs.slice(0, 20);
  } catch {
    return [];
  }
}

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/chat", label: "Chat", icon: MessageSquare },
  { href: "/import", label: "Import", icon: Upload },
  { href: "/reports", label: "Gap Analysis", icon: BarChart3 },
  { href: "/reports?tab=dis", label: "DIS Extract", icon: Database },
  { href: "/reports?tab=blue-planet", label: "Blue Planet Extract", icon: Database },
  { id: "extract-cmdb", href: "/reports?tab=cmdb", label: "CMDB Extract", icon: Database },
];

export function Sidebar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [activeHash, setActiveHash] = useState("");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // Hydrate client-only state after mount
    setMounted(true); // eslint-disable-line react-hooks/set-state-in-effect -- hydration
    setConversations(loadConversationList());
    setActiveHash(window.location.hash.slice(1));

    const handleStorage = () => {
      setConversations(loadConversationList());
    };
    const handleHashChange = () => {
      setActiveHash(window.location.hash.slice(1));
    };
    window.addEventListener("storage", handleStorage);
    window.addEventListener("hashchange", handleHashChange);
    const interval = setInterval(handleStorage, 2000);
    return () => {
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener("hashchange", handleHashChange);
      clearInterval(interval);
    };
  }, []);

  const handleNewChat = () => {
    window.location.hash = "";
  };

  const handleDeleteConversation = (id: string) => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const convs = JSON.parse(raw) as ConversationItem[];
        const updated = convs.filter((c) => c.id !== id);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
        setConversations(updated.slice(0, 20));
      }
    } catch { /* ignore */ }

    if (activeHash === id) {
      window.location.hash = "";
    }
  };

  const isOnChat = pathname === "/chat";

  return (
    <aside className="w-64 h-full bg-sidebar flex flex-col">
      {/* Brand + New Chat */}
      <div className="p-3">
        <div className="flex items-center justify-between px-2 mb-3">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center">
              <span className="text-primary text-sm font-bold">B</span>
            </div>
            <span className="text-sm font-semibold text-foreground">BluPl Insight</span>
          </div>
        </div>
        {isOnChat ? (
          <button
            onClick={handleNewChat}
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-foreground hover:bg-sidebar-hover transition-colors w-full"
          >
            <Plus size={16} />
            New chat
          </button>
        ) : (
          <Link
            href="/chat"
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-foreground hover:bg-sidebar-hover transition-colors w-full"
          >
            <Plus size={16} />
            New chat
          </Link>
        )}
      </div>

      {/* Navigation */}
      <nav className="px-3 space-y-0.5">
        {navItems.map((item) => {
          const Icon = item.icon;
          
          // Check if item is active based on pathname AND query params
          const itemUrl = new URL(item.href, "http://localhost");
          const itemTab = itemUrl.searchParams.get("tab");
          const currentTab = searchParams.get("tab");
          
          const isActive = pathname === itemUrl.pathname && itemTab === currentTab;
          
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors",
                isActive
                  ? "bg-sidebar-active text-foreground font-medium"
                  : "text-muted hover:bg-sidebar-hover hover:text-foreground"
              )}
            >
              <Icon size={16} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* Recent Conversations */}
      {mounted && conversations.length > 0 && (
        <div className="flex-1 overflow-y-auto px-3 mt-4 border-t border-border pt-3">
          <p className="text-[11px] text-muted font-medium uppercase tracking-wide px-3 mb-1.5">
            Recent
          </p>
          <div className="space-y-0.5">
            {conversations.map((conv) => (
              <div
                key={conv.id}
                className={cn(
                  "group flex items-center rounded-lg text-sm transition-colors",
                  activeHash === conv.id
                    ? "bg-sidebar-active text-foreground"
                    : "text-muted hover:bg-sidebar-hover hover:text-foreground"
                )}
              >
                <Link
                  href={`/chat#${conv.id}`}
                  onClick={() => {
                    if (isOnChat) {
                      window.location.hash = conv.id;
                    }
                  }}
                  className="flex-1 px-3 py-1.5 truncate"
                >
                  {conv.title}
                </Link>
                <button
                  onClick={() => handleDeleteConversation(conv.id)}
                  className="opacity-0 group-hover:opacity-100 p-1.5 mr-1 rounded text-muted hover:text-red-400 transition-all"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </aside>
  );
}
