import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { reports } from "../api/client";

export function ReportPreview() {
  const { id } = useParams<{ id: string }>();
  const [html, setHtml] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [params, setParams] = useState<Record<string, string>>({});
  const [reportName, setReportName] = useState("");

  useEffect(() => {
    if (!id) return;
    reports.get(id).then((r) => {
      setReportName(r.name);
      // Build default parameter inputs
      const paramDefs = r.parameters || {};
      const defaults: Record<string, string> = {};
      for (const [key, def] of Object.entries(paramDefs)) {
        defaults[key] = (def.default as string) || "";
      }
      setParams(defaults);
    });
  }, [id]);

  const handleRun = async () => {
    if (!id) return;
    setError(null);
    try {
      const result = await reports.run(id, { parameters: params, format: "html" });
      setHtml(result.html);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to run report");
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100vh" }}>
      <div style={{ padding: "12px 16px", borderBottom: "1px solid #e5e7eb", display: "flex", alignItems: "center", gap: 16, background: "#fff" }}>
        <Link to="/reports" style={{ color: "#2563eb", fontSize: 14, textDecoration: "none" }}>Back</Link>
        <span style={{ fontWeight: 600 }}>{reportName || "Report Preview"}</span>
        <div style={{ flex: 1 }} />
        {Object.entries(params).map(([key, val]) => (
          <div key={key} style={{ display: "flex", alignItems: "center", gap: 4 }}>
            <label style={{ fontSize: 12, fontWeight: 600 }}>{key}:</label>
            <input
              style={{ padding: "4px 8px", border: "1px solid #d1d5db", borderRadius: 4, fontSize: 12, width: 120 }}
              value={val}
              onChange={(e) => setParams((p) => ({ ...p, [key]: e.target.value }))}
            />
          </div>
        ))}
        <button onClick={handleRun} style={{ padding: "6px 16px", borderRadius: 6, border: "none", background: "#2563eb", color: "#fff", cursor: "pointer", fontSize: 13 }}>
          Run
        </button>
      </div>

      {error && <div style={{ padding: 12, background: "#fef2f2", color: "#dc2626", fontSize: 13 }}>{error}</div>}

      <div style={{ flex: 1, overflow: "auto" }}>
        {html ? (
          <iframe srcDoc={html} style={{ width: "100%", height: "100%", border: "none" }} title="Preview" />
        ) : (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%", color: "#9ca3af" }}>
            Click "Run" to generate the report
          </div>
        )}
      </div>
    </div>
  );
}
