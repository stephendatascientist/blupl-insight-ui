"use client";

import { useEffect, useState, Suspense, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { reportsApi, PivotRecord } from "@/lib/api";
import { 
  Loader2, 
  AlertCircle
} from "lucide-react";
import { ExtractView } from "@/components/reports/extract-view";
import { OdooPivotTable } from "@/components/reports/odoo-pivot-table";

const AVAILABLE_FIELDS = [
  "asset_name", "ip_address", "in_dis", "in_bp", "in_cmdb", 
  "dis_owner", "bp_management_domain", "dis_hostname", 
  "dis_ip", "dis_status", "bp_impl_status"
];

export interface SavedReport {
  id: string;
  name: string;
  description: string;
  config: {
    rows: string[];
    cols: string[];
    vals: string[];
    aggregatorName: string;
    rendererName?: string;
  };
  filter?: (r: PivotRecord) => boolean;
}

const SAVED_REPORTS: SavedReport[] = [
  {
    id: "dis-missing-bp",
    name: "DIS Missing in Blue Planet",
    description: "Assets in DIS but not in Blue Planet, grouped by Owner.",
    config: {
      rows: ["dis_owner"],
      cols: [],
      vals: ["asset_name"],
      aggregatorName: "Count",
    },
    filter: (r: PivotRecord) => Boolean(r.in_dis && !r.in_bp)
  },
  {
    id: "dis-bp-missing-cmdb",
    name: "DIS & BP missing in CMDB",
    description: "Assets in DIS or BP but missing from CMDB.",
    config: {
      rows: ["bp_management_domain"],
      cols: [],
      vals: ["asset_name"],
      aggregatorName: "Count",
    },
    filter: (r: PivotRecord) => Boolean((r.in_dis || r.in_bp) && !r.in_cmdb)
  },
  {
    id: "dis-duplicates",
    name: "DIS Duplicate Counts",
    description: "Find duplicated hostnames within DIS records.",
    config: {
      rows: ["dis_hostname", "dis_ip"],
      cols: [],
      vals: ["asset_name"],
      aggregatorName: "Count",
    },
    filter: (r: PivotRecord) => Boolean(r.in_dis)
  },
  {
    id: "dis-missing-ip",
    name: "DIS assets missing IP address",
    description: "DIS assets without a valid IP address, by Owner.",
    config: {
      rows: ["dis_owner"],
      cols: [],
      vals: ["asset_name"],
      aggregatorName: "Count",
    },
    filter: (r: PivotRecord) => Boolean(r.in_dis && (!r.dis_ip || r.dis_ip === ""))
  },
  {
    id: "status-discrepancy",
    name: "DIS vs BPI Status Discrepancy",
    description: "Mismatched status between DIS and BP for the same assets.",
    config: {
      rows: ["dis_owner", "dis_status", "bp_impl_status"],
      cols: [],
      vals: ["asset_name"],
      aggregatorName: "Count",
    },
    filter: (r: PivotRecord) => Boolean(r.in_dis && r.in_bp && r.dis_status !== r.bp_impl_status)
  },
];


function ReportsContent() {
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab") as "pivot" | "dis" | "blue-planet" | "cmdb" | null;
  const activeTab = tabParam || "pivot";

  const [pivotData, setPivotData] = useState<PivotRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);

  useEffect(() => {
    async function loadData() {
      try {
        const data = await reportsApi.getPivotData();
        setPivotData(data);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Failed to load pivot data");
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const filteredData = useMemo(() => {
    if (!selectedReportId) return pivotData;
    const report = SAVED_REPORTS.find((r) => r.id === selectedReportId);
    return report && report.filter ? pivotData.filter(report.filter) : pivotData;
  }, [pivotData, selectedReportId]);

  if (activeTab !== "pivot") {
    return (
      <div className="flex flex-col h-full bg-background">
        <header className="border-b border-border bg-background px-8 py-6">
          <h1 className="text-2xl font-bold tracking-tight capitalize">{activeTab.replace("-", " ")} Extract</h1>
          <p className="text-muted text-sm mt-1">Explore raw records from the dataset.</p>
        </header>
        <div className="flex-1 overflow-y-auto p-8">
          {activeTab !== "pivot" && <ExtractView type={activeTab} />}
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full bg-[#f8f9fa] overflow-hidden flex-col">
      <div className="flex-1 overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center justify-center h-full py-40">
            <Loader2 className="h-12 w-12 animate-spin text-[#714B67] mb-4" />
            <p className="text-[#495057] font-medium">Crunching your analysis...</p>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center h-full py-40">
            <div className="bg-red-50 border border-red-200 rounded-xl p-8 max-w-lg text-center">
              <AlertCircle size={40} className="text-red-500 mx-auto mb-4" />
              <h3 className="text-red-700 font-bold mb-2">Analysis Failed</h3>
              <p className="text-red-600 text-sm mb-6">{error}</p>
              <button onClick={() => window.location.reload()} className="bg-red-600 text-white px-6 py-2 rounded-lg font-bold">Retry</button>
            </div>
          </div>
        ) : (
          <OdooPivotTable 
            data={filteredData} 
            availableFields={AVAILABLE_FIELDS} 
            savedReports={SAVED_REPORTS}
            selectedReportId={selectedReportId}
            onSelectReport={setSelectedReportId}
          />
        )}
      </div>
    </div>
  );
}

export default function ReportsPage() {
  return (
    <Suspense fallback={
      <div className="flex h-screen items-center justify-center bg-[#f8f9fa]">
        <Loader2 className="h-10 w-10 animate-spin text-[#00a09d]" />
      </div>
    }>
      <ReportsContent />
    </Suspense>
  );
}
