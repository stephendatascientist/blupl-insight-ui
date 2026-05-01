"use client";

import { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import { Popover } from "@/components/ui/popover";
import { 
  ChevronDown, 
  Check,
  Star
} from "lucide-react";

import 'react-pivottable/pivottable.css';
import TableRenderers from 'react-pivottable/TableRenderers';

// Dynamically import Plotly due to Next.js SSR constraints with window object
const PlotlyRenderers = dynamic(() => import('react-pivottable/PlotlyRenderers').then((mod) => {
  return import('react-plotly.js/factory').then((factory) => {
    return import('plotly.js-basic-dist-min').then((Plotly) => {
      const Plot = factory.default(Plotly.default);
      return mod.default(Plot);
    });
  });
}), { ssr: false });

const PivotTableUI = dynamic(() => import('react-pivottable/PivotTableUI'), { ssr: false });

interface SavedReport {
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
}

interface OdooPivotTableProps {
  data: any[];
  availableFields: string[];
  savedReports?: SavedReport[];
  selectedReportId?: string | null;
  onSelectReport?: (id: string | null) => void;
}

export function OdooPivotTable({ 
  data, 
  availableFields,
  savedReports = [],
  selectedReportId,
  onSelectReport
}: OdooPivotTableProps) {
  const [pivotState, setPivotState] = useState<any>({
    rows: ["dis_owner"],
    cols: [],
    vals: ["asset_name"],
    aggregatorName: "Count",
    rendererName: "Table"
  });

  const [plotlyRenderers, setPlotlyRenderers] = useState<any>({});

  useEffect(() => {
    // Load Plotly renderers on mount
    import('react-pivottable/PlotlyRenderers').then((mod) => {
      import('react-plotly.js/factory').then((factory) => {
        import('plotly.js-basic-dist-min').then((Plotly) => {
          const Plot = factory.default(Plotly.default);
          setPlotlyRenderers(mod.default(Plot));
        });
      });
    });
  }, []);

  useEffect(() => {
    if (selectedReportId) {
      const report = savedReports.find(r => r.id === selectedReportId);
      if (report) {
        setPivotState((prev: any) => ({
          ...prev,
          rows: report.config.rows || [],
          cols: report.config.cols || [],
          vals: report.config.vals || ["asset_name"],
          aggregatorName: report.config.aggregatorName || "Count",
          rendererName: report.config.rendererName || "Table"
        }));
      }
    }
  }, [selectedReportId, savedReports]);

  const renderers = { ...TableRenderers, ...plotlyRenderers };

  return (
    <div className="flex flex-col h-full bg-white text-[13px] text-[#212529]">
      {/* Odoo Toolbar (Simplified for react-pivottable integration) */}
      <div className="flex items-center gap-2 p-3 border-b border-[#dee2e6] bg-[#f8f9fa]">
        <Popover
          trigger={
            <button className="flex items-center gap-2 bg-[#f0eeee] hover:bg-[#e2e2e2] text-[#212529] px-3 py-1.5 rounded text-sm font-medium border border-[#dee2e6] transition-colors ml-2">
              <Star size={14} className={selectedReportId ? "fill-yellow-400 text-yellow-400" : ""} />
              Favorites
              <ChevronDown size={14} />
            </button>
          }
        >
          <div className="py-1 min-w-[250px]">
            {savedReports.map(report => (
              <div 
                key={report.id} 
                className="px-4 py-2 hover:bg-[#f8f9fa] cursor-pointer"
                onClick={() => {
                  if (onSelectReport) {
                    onSelectReport(selectedReportId === report.id ? null : report.id);
                  }
                }}
              >
                <div className="flex items-center gap-2">
                  <div className="w-4 flex justify-center">
                    {selectedReportId === report.id && <Check size={14} className="text-[#00a09d]" />}
                  </div>
                  <span className="font-medium text-sm">{report.name}</span>
                </div>
                <p className="text-xs text-muted ml-6 mt-0.5">{report.description}</p>
              </div>
            ))}
            {savedReports.length === 0 && (
              <div className="px-4 py-2 text-sm text-muted">No saved reports</div>
            )}
          </div>
        </Popover>

        <button className="bg-[#f0eeee] hover:bg-[#e2e2e2] text-[#212529] px-3 py-1.5 rounded text-sm font-medium border border-[#dee2e6] transition-colors ml-2">
          Insert in Spreadsheet
        </button>
      </div>

      {/* Pivot Table */}
      <div className="flex-1 overflow-auto p-4 bg-white pivot-wrapper">
        <style dangerouslySetInnerHTML={{__html: `
          .pvtUi {
            width: 100%;
          }
          .pvtUi td {
            font-family: inherit;
          }
          .pvtAxisContainer {
            background-color: #f8f9fa;
          }
          .pvtVals {
            background-color: #f8f9fa;
          }
        `}} />
        <PivotTableUI
          data={data}
          onChange={(s: any) => setPivotState(s)}
          renderers={renderers}
          {...pivotState}
        />
      </div>
    </div>
  );
}
