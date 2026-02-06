import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useReportStore } from "../stores/reportStore";
import { useUIStore } from "../stores/uiStore";
import { Canvas } from "../components/builder/Canvas";
import { ElementToolbar } from "../components/builder/ElementToolbar";
import { PropertyPanel } from "../components/builder/PropertyPanel";
import { reports } from "../api/client";

export function ReportBuilder() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { report, layout, isDirty, loadReport, newReport, save } = useReportStore();
  const { previewHtml, setPreviewHtml } = useUIStore();
  const [saveName, setSaveName] = useState("");
  const [showSaveDialog, setShowSaveDialog] = useState(false);

  useEffect(() => {
    if (id) {
      loadReport(id);
    } else {
      newReport();
    }
  }, [id, loadReport, newReport]);

  const handleSave = async () => {
    if (report) {
      await save(report.name);
    } else {
      setShowSaveDialog(true);
    }
  };

  const handleSaveNew = async () => {
    if (!saveName.trim()) return;
    await save(saveName.trim());
    setShowSaveDialog(false);
    const r = useReportStore.getState().report;
    if (r) navigate(`/reports/${r.id}`, { replace: true });
  };

  const handlePreview = async () => {
    if (!report) return;
    try {
      const result = await reports.run(report.id, { parameters: {}, format: "html" });
      setPreviewHtml(result.html);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Preview failed");
    }
  };

  const handleExport = async (format: "pdf" | "excel") => {
    if (!report) return;
    try {
      const blob = await reports.runRaw(report.id, { parameters: {}, format });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${report.name}.${format === "pdf" ? "pdf" : "xlsx"}`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Export failed");
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100vh" }}>
      {/* Toolbar */}
      <div style={toolbarStyle}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <button onClick={() => navigate("/reports")} style={toolBtn}>Back</button>
          <span style={{ fontWeight: 600, fontSize: 16 }}>
            {report ? report.name : "New Report"}
            {isDirty && <span style={{ color: "#f59e0b" }}> *</span>}
          </span>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={handleSave} style={{ ...toolBtn, background: "#2563eb", color: "#fff" }}>Save</button>
          {report && <button onClick={handlePreview} style={toolBtn}>Preview</button>}
          {report && <button onClick={() => handleExport("pdf")} style={toolBtn}>PDF</button>}
          {report && <button onClick={() => handleExport("excel")} style={toolBtn}>Excel</button>}
        </div>
      </div>

      {/* Save dialog */}
      {showSaveDialog && (
        <div style={dialogOverlay}>
          <div style={dialogBox}>
            <h3 style={{ marginBottom: 12 }}>Save Report</h3>
            <input
              style={dialogInput}
              placeholder="Report name"
              value={saveName}
              onChange={(e) => setSaveName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSaveNew()}
              autoFocus
            />
            <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
              <button onClick={handleSaveNew} style={{ ...toolBtn, background: "#2563eb", color: "#fff" }}>Save</button>
              <button onClick={() => setShowSaveDialog(false)} style={toolBtn}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Main area */}
      <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>
        {/* Left: Element Palette */}
        <ElementToolbar />

        {/* Center: Canvas */}
        <div style={{ flex: 1, overflow: "auto", background: "#f3f4f6", padding: 16 }}>
          <Canvas />
        </div>

        {/* Right: Property Panel */}
        <PropertyPanel />
      </div>

      {/* Bottom: Preview */}
      {previewHtml && (
        <div style={{ height: 300, borderTop: "2px solid #e5e7eb", position: "relative" }}>
          <button
            onClick={() => setPreviewHtml(null)}
            style={{ position: "absolute", top: 4, right: 8, zIndex: 10, ...toolBtn, padding: "2px 8px", fontSize: 12 }}
          >
            Close
          </button>
          <iframe
            srcDoc={previewHtml}
            style={{ width: "100%", height: "100%", border: "none" }}
            title="Report Preview"
          />
        </div>
      )}
    </div>
  );
}

const toolbarStyle: React.CSSProperties = {
  display: "flex", justifyContent: "space-between", alignItems: "center",
  padding: "8px 16px", borderBottom: "1px solid #e5e7eb", background: "#fff",
};
const toolBtn: React.CSSProperties = {
  padding: "6px 14px", borderRadius: 6, border: "1px solid #d1d5db",
  background: "#fff", cursor: "pointer", fontSize: 13,
};
const dialogOverlay: React.CSSProperties = {
  position: "fixed", inset: 0, background: "rgba(0,0,0,0.3)",
  display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100,
};
const dialogBox: React.CSSProperties = {
  background: "#fff", borderRadius: 8, padding: 24, minWidth: 320,
};
const dialogInput: React.CSSProperties = {
  width: "100%", padding: "8px 12px", border: "1px solid #d1d5db", borderRadius: 6, fontSize: 14,
};
