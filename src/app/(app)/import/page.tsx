"use client";

import { useState } from "react";
import { Upload, FileSpreadsheet, CheckCircle, AlertCircle } from "lucide-react";

interface ImportResult {
  batch_id: string;
  filename: string;
  rows_inserted: Record<string, number>;
  errors: string[];
  total_rows: number;
  status: string;
}

export default function ImportPage() {
  const [result, setResult] = useState<ImportResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    setError("");
    setResult(null);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const token = localStorage.getItem("token");
      const res = await fetch("/api/v1/import", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || `Upload failed: ${res.status}`);
      }

      setResult(await res.json());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <h1 className="text-xl font-semibold text-foreground mb-6">Import Data</h1>

      <div className="border-2 border-dashed border-border rounded-2xl p-8 text-center hover:border-primary/50 transition-colors bg-card">
        <Upload className="mx-auto mb-4 text-muted" size={36} />
        <p className="text-foreground font-medium mb-1 text-sm">Upload a spreadsheet</p>
        <p className="text-muted text-xs mb-4">
          Supports .xlsx, .xls, and .csv files
        </p>
        <label className="inline-block cursor-pointer px-4 py-2 rounded-lg bg-primary text-primary-foreground font-medium hover:bg-primary-hover transition-colors text-sm">
          Choose File
          <input
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={handleUpload}
            className="hidden"
            disabled={loading}
          />
        </label>
      </div>

      {loading && (
        <div className="mt-6 p-4 rounded-xl bg-card border border-border">
          <div className="flex items-center gap-3">
            <div className="animate-spin w-5 h-5 border-2 border-primary border-t-transparent rounded-full" />
            <span className="text-foreground">Importing file...</span>
          </div>
        </div>
      )}

      {error && (
        <div className="mt-6 p-4 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800">
          <div className="flex items-center gap-3">
            <AlertCircle className="text-red-500" size={20} />
            <span className="text-red-600 dark:text-red-400">{error}</span>
          </div>
        </div>
      )}

      {result && (
        <div className="mt-6 p-4 rounded-xl bg-card border border-border space-y-4">
          <div className="flex items-center gap-3">
            <CheckCircle className="text-green-500" size={20} />
            <span className="text-foreground font-medium">
              Import successful
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 rounded-lg bg-background">
              <p className="text-xs text-muted">Filename</p>
              <p className="font-medium text-foreground flex items-center gap-2">
                <FileSpreadsheet size={14} />
                {result.filename}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-background">
              <p className="text-xs text-muted">Total Rows</p>
              <p className="font-medium text-foreground">{result.total_rows}</p>
            </div>
          </div>

          <div>
            <p className="text-sm font-medium text-foreground mb-2">
              Rows by sheet:
            </p>
            <div className="space-y-1">
              {Object.entries(result.rows_inserted).map(([sheet, count]) => (
                <div
                  key={sheet}
                  className="flex justify-between text-sm px-3 py-2 rounded-lg bg-background"
                >
                  <span className="text-foreground">{sheet}</span>
                  <span className="text-muted">{count} rows</span>
                </div>
              ))}
            </div>
          </div>

          {result.errors.length > 0 && (
            <div>
              <p className="text-sm font-medium text-red-500 mb-1">Errors:</p>
              <ul className="text-sm text-red-400 space-y-1">
                {result.errors.map((err, i) => (
                  <li key={i}>• {err}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
