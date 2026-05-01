"use client";

import { LogOut } from "lucide-react";
import { ThemeToggle } from "./theme-toggle";
import { useAuth } from "@/context/auth-context";

export function Header() {
  const { logout } = useAuth();

  return (
    <header className="h-12 bg-background flex items-center justify-end px-4 gap-1">
      <ThemeToggle />
      <button
        onClick={logout}
        className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-sm text-muted hover:text-foreground hover:bg-sidebar-hover transition-colors"
      >
        <LogOut size={15} />
        <span className="hidden sm:inline">Logout</span>
      </button>
    </header>
  );
}
