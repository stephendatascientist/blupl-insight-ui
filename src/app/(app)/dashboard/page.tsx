"use client";

import { useState, useEffect } from "react";
import { Database, MessageSquare, Zap, Clock, HardDrive } from "lucide-react";

interface DashboardData {
  imports: { batch_id: string; filename: string; total_rows: number; created_at: string }[];
  analytics: { total_chats: number; avg_confidence: number; avg_latency_ms: number };
  tokenUsage: { date: string; tokens_total: number }[];
  dbStats: { table_name: string; row_count: number; size_bytes: number }[];
  latency: { avg_ms: number; p95_ms: number; p99_ms: number };
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchDashboard() {
      const token = localStorage.getItem("token");
      const headers = { Authorization: `Bearer ${token}` };

      try {
        const [imports, analytics, tokenUsage, dbStats, latency] =
          await Promise.all([
            fetch("/api/v1/dashboard/imports", { headers }).then((r) => r.json()),
            fetch("/api/v1/dashboard/chat-analytics", { headers }).then((r) => r.json()),
            fetch("/api/v1/dashboard/token-usage?days=7", { headers }).then((r) => r.json()),
            fetch("/api/v1/dashboard/db-stats", { headers }).then((r) => r.json()),
            fetch("/api/v1/dashboard/latency", { headers }).then((r) => r.json()),
          ]);
        setData({ imports, analytics, tokenUsage, dbStats, latency });
      } catch {
        // Dashboard data is best-effort
      } finally {
        setLoading(false);
      }
    }
    fetchDashboard();
  }, []);

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 w-48 bg-border rounded" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-32 bg-border rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 max-w-5xl mx-auto">
      <h1 className="text-xl font-semibold text-foreground">Dashboard</h1>

      {/* Stats cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard
          icon={<MessageSquare size={20} />}
          label="Total Chats"
          value={data?.analytics?.total_chats ?? 0}
        />
        <StatCard
          icon={<Zap size={20} />}
          label="Avg Confidence"
          value={`${((data?.analytics?.avg_confidence ?? 0) * 100).toFixed(0)}%`}
        />
        <StatCard
          icon={<Clock size={20} />}
          label="Avg Latency"
          value={`${data?.analytics?.avg_latency_ms?.toFixed(0) ?? 0}ms`}
        />
      </div>

      {/* Latency breakdown */}
      {data?.latency && (
        <div className="p-4 rounded-xl bg-card border border-border">
          <h2 className="text-sm font-medium text-foreground mb-3 flex items-center gap-2">
            <Clock size={16} /> Latency Percentiles
          </h2>
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <p className="text-2xl font-bold text-foreground">{data.latency.avg_ms?.toFixed(0)}ms</p>
              <p className="text-xs text-muted">Average</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{data.latency.p95_ms?.toFixed(0)}ms</p>
              <p className="text-xs text-muted">P95</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{data.latency.p99_ms?.toFixed(0)}ms</p>
              <p className="text-xs text-muted">P99</p>
            </div>
          </div>
        </div>
      )}

      {/* Token usage (7 day) */}
      {data?.tokenUsage && data.tokenUsage.length > 0 && (
        <div className="p-4 rounded-xl bg-card border border-border">
          <h2 className="text-sm font-medium text-foreground mb-3 flex items-center gap-2">
            <Zap size={16} /> Token Usage (7 days)
          </h2>
          <div className="space-y-2">
            {data.tokenUsage.map((day) => (
              <div key={day.date} className="flex justify-between text-sm">
                <span className="text-muted">{day.date}</span>
                <span className="text-foreground font-medium">
                  {day.tokens_total.toLocaleString()} tokens
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* DB Stats */}
      {data?.dbStats && data.dbStats.length > 0 && (
        <div className="p-4 rounded-xl bg-card border border-border">
          <h2 className="text-sm font-medium text-foreground mb-3 flex items-center gap-2">
            <HardDrive size={16} /> Database Tables
          </h2>
          <div className="space-y-2">
            {data.dbStats.map((table) => (
              <div
                key={table.table_name}
                className="flex justify-between text-sm px-3 py-2 rounded-lg bg-background"
              >
                <span className="text-foreground">{table.table_name}</span>
                <span className="text-muted">{table.row_count.toLocaleString()} rows</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent Imports */}
      {data?.imports && data.imports.length > 0 && (
        <div className="p-4 rounded-xl bg-card border border-border">
          <h2 className="text-sm font-medium text-foreground mb-3 flex items-center gap-2">
            <Database size={16} /> Recent Imports
          </h2>
          <div className="space-y-2">
            {data.imports.map((imp) => (
              <div
                key={imp.batch_id}
                className="flex justify-between text-sm px-3 py-2 rounded-lg bg-background"
              >
                <span className="text-foreground">{imp.filename}</span>
                <span className="text-muted">{imp.total_rows} rows</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
}) {
  return (
    <div className="p-4 rounded-xl bg-card border border-border shadow-sm">
      <div className="flex items-center gap-2 text-muted mb-2">
        {icon}
        <span className="text-xs font-medium">{label}</span>
      </div>
      <p className="text-2xl font-semibold text-foreground">{value}</p>
    </div>
  );
}
