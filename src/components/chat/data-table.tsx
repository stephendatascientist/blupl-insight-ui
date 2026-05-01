"use client";

import type { MessageData } from "@/hooks/use-chat-stream";

const MAX_PREVIEW_ROWS = 100;

export function DataTable({ data }: { data: MessageData }) {
  const rows = data.rows.slice(0, MAX_PREVIEW_ROWS);
  const hasMore = data.total_rows > MAX_PREVIEW_ROWS;

  return (
    <div className="my-3">
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="min-w-full text-xs">
          <thead className="bg-code-bg border-b border-border">
            <tr>
              {data.columns.map((col) => (
                <th
                  key={col}
                  className="px-3 py-2 text-left font-medium text-muted whitespace-nowrap"
                >
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i} className="border-t border-border hover:bg-code-bg/50 transition-colors">
                {data.columns.map((col) => (
                  <td key={col} className="px-3 py-1.5 whitespace-nowrap text-foreground/80">
                    {row[col] != null ? String(row[col]) : "—"}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {hasMore && (
        <p className="mt-1.5 text-[11px] text-muted">
          Showing {MAX_PREVIEW_ROWS} of {data.total_rows.toLocaleString()} rows
        </p>
      )}
    </div>
  );
}
