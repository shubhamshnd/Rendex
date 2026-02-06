import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { reports, type ReportSummary } from "../api/client";

export function ReportList() {
  const [items, setItems] = useState<ReportSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    reports.list().then(setItems).finally(() => setLoading(false));
  }, []);

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this report?")) return;
    await reports.delete(id);
    setItems((prev) => prev.filter((r) => r.id !== id));
  };

  return (
    <div style={{ maxWidth: 900, margin: "0 auto", padding: 24 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <h1 style={{ fontSize: 24 }}>Reports</h1>
        <div style={{ display: "flex", gap: 8 }}>
          <Link to="/datasources" style={linkBtnStyle}>Data Sources</Link>
          <Link to="/reports/new" style={{ ...linkBtnStyle, background: "#2563eb", color: "#fff" }}>+ New Report</Link>
        </div>
      </div>

      {loading ? (
        <p>Loading...</p>
      ) : items.length === 0 ? (
        <p style={{ color: "#666" }}>No reports yet. Create your first report.</p>
      ) : (
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ borderBottom: "2px solid #e5e7eb" }}>
              <th style={thStyle}>Name</th>
              <th style={thStyle}>Description</th>
              <th style={thStyle}>Version</th>
              <th style={thStyle}>Updated</th>
              <th style={thStyle}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.map((r) => (
              <tr key={r.id} style={{ borderBottom: "1px solid #e5e7eb" }}>
                <td style={tdStyle}>
                  <Link to={`/reports/${r.id}`} style={{ color: "#2563eb" }}>{r.name}</Link>
                </td>
                <td style={tdStyle}>{r.description || "—"}</td>
                <td style={tdStyle}>{r.version}</td>
                <td style={tdStyle}>{new Date(r.updatedAt).toLocaleDateString()}</td>
                <td style={tdStyle}>
                  <button onClick={() => navigate(`/reports/${r.id}`)} style={smallBtnStyle}>Edit</button>
                  <button onClick={() => navigate(`/reports/${r.id}/preview`)} style={smallBtnStyle}>Preview</button>
                  <button onClick={() => handleDelete(r.id)} style={{ ...smallBtnStyle, color: "#dc2626" }}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

const thStyle: React.CSSProperties = { textAlign: "left", padding: "8px 12px", fontSize: 13, color: "#6b7280" };
const tdStyle: React.CSSProperties = { padding: "10px 12px", fontSize: 14 };
const smallBtnStyle: React.CSSProperties = {
  padding: "4px 10px", marginRight: 4, border: "1px solid #d1d5db",
  borderRadius: 4, background: "#fff", cursor: "pointer", fontSize: 12,
};
const linkBtnStyle: React.CSSProperties = {
  padding: "8px 16px", borderRadius: 6, border: "1px solid #d1d5db",
  textDecoration: "none", color: "#333", fontSize: 14,
};
