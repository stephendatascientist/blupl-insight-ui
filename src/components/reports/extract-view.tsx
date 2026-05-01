"use client";

import { useEffect, useState, useCallback } from "react";
import { reportsApi, ExtractResponse } from "@/lib/api";
import { Search, ChevronLeft, ChevronRight, Loader2 } from "lucide-react";

interface ExtractViewProps {
  type: "blue-planet" | "cmdb" | "dis";
}

export function ExtractView({ type }: ExtractViewProps) {
  const [data, setData] = useState<ExtractResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const limit = 20;

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const response = await reportsApi.getExtractData(type, {
        limit,
        offset: page * limit,
        search: search || undefined,
      });
      setData(response as ExtractResponse);
      setError(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to fetch data");
    } finally {
      setLoading(false);
    }
  }, [type, page, search]);

  useEffect(() => {
    const timer = setTimeout(fetchData, 500);
    return () => clearTimeout(timer);
  }, [fetchData]);

  if (error) {
    return (
      <div className="p-8 text-center text-red-500 bg-red-50 rounded-lg">
        {error}
      </div>
    );
  }

  const columns = data?.items?.[0] ? Object.keys(data.items[0]) : [];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted h-4 w-4" />
          <input
            type="text"
            placeholder="Search across all columns..."
            className="w-full bg-background border border-border rounded-lg pl-10 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
          />
        </div>
        <div className="text-sm text-muted">
          Total: <span className="font-medium text-foreground">{data?.total || 0}</span> records
        </div>
      </div>

      <div className="border border-border rounded-xl overflow-hidden bg-background">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead className="bg-muted/50 border-b border-border">
              <tr>
                {columns.map((col) => (
                  <th key={col} className="px-4 py-3 font-medium text-muted capitalize whitespace-nowrap">
                    {col.replace(/_/g, " ")}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={columns.length || 1} className="px-4 py-12 text-center text-muted">
                    <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2" />
                    Loading data...
                  </td>
                </tr>
              ) : data?.items.length === 0 ? (
                <tr>
                  <td colSpan={columns.length || 1} className="px-4 py-12 text-center text-muted">
                    No results found
                  </td>
                </tr>
              ) : (
                data?.items.map((item, idx) => (
                  <tr key={idx} className="border-b border-border/50 hover:bg-muted/20 transition-colors">
                    {columns.map((col) => (
                      <td key={col} className="px-4 py-3 whitespace-nowrap max-w-[300px] truncate">
                        {String(item[col] ?? "-")}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex items-center justify-between pt-2">
        <div className="text-sm text-muted">
          Showing {page * limit + 1} to {Math.min((page + 1) * limit, data?.total || 0)} of {data?.total || 0}
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            disabled={page === 0 || loading}
            className="p-2 border border-border rounded-lg disabled:opacity-50 hover:bg-muted transition-colors"
          >
            <ChevronLeft size={16} />
          </button>
          <button
            onClick={() => setPage((p) => p + 1)}
            disabled={!data || (page + 1) * limit >= data.total || loading}
            className="p-2 border border-border rounded-lg disabled:opacity-50 hover:bg-muted transition-colors"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
