import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { dataSources, type DataSource, type CreateDataSource } from "../api/client";

export function DataSourcesPage() {
  const [items, setItems] = useState<DataSource[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<CreateDataSource>({
    name: "",
    type: "postgres",
    connection: { host: "localhost", port: 5432, database: "", user: "postgres", password: "" },
  });
  const [testResult, setTestResult] = useState<string | null>(null);

  useEffect(() => {
    dataSources.list().then(setItems).finally(() => setLoading(false));
  }, []);

  const handleCreate = async () => {
    const created = await dataSources.create(form);
    setItems((prev) => [created, ...prev]);
    setShowForm(false);
    setForm({ name: "", type: "postgres", connection: { host: "localhost", port: 5432, database: "", user: "postgres", password: "" } });
  };

  const handleTest = async (id: string) => {
    setTestResult(null);
    const result = await dataSources.test(id);
    setTestResult(`${result.success ? "OK" : "FAIL"}: ${result.message}`);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this data source?")) return;
    await dataSources.delete(id);
    setItems((prev) => prev.filter((d) => d.id !== id));
  };

  const conn = form.connection as Record<string, string | number>;

  return (
    <div style={{ maxWidth: 900, margin: "0 auto", padding: 24 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <h1 style={{ fontSize: 24 }}>Data Sources</h1>
        <div style={{ display: "flex", gap: 8 }}>
          <Link to="/reports" style={linkBtn}>Back to Reports</Link>
          <button onClick={() => setShowForm(!showForm)} style={{ ...linkBtn, background: "#2563eb", color: "#fff", border: "none", cursor: "pointer" }}>
            + New Data Source
          </button>
        </div>
      </div>

      {showForm && (
        <div style={{ border: "1px solid #d1d5db", borderRadius: 8, padding: 16, marginBottom: 24 }}>
          <div style={fieldRow}>
            <label style={labelStyle}>Name</label>
            <input style={inputStyle} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div style={fieldRow}>
            <label style={labelStyle}>Type</label>
            <select style={inputStyle} value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as CreateDataSource["type"] })}>
              <option value="postgres">PostgreSQL</option>
              <option value="mysql">MySQL</option>
              <option value="sqlite">SQLite</option>
            </select>
          </div>
          <div style={fieldRow}>
            <label style={labelStyle}>Host</label>
            <input style={inputStyle} value={conn.host || ""} onChange={(e) => setForm({ ...form, connection: { ...form.connection, host: e.target.value } })} />
          </div>
          <div style={fieldRow}>
            <label style={labelStyle}>Port</label>
            <input style={inputStyle} type="number" value={conn.port || ""} onChange={(e) => setForm({ ...form, connection: { ...form.connection, port: parseInt(e.target.value) || 0 } })} />
          </div>
          <div style={fieldRow}>
            <label style={labelStyle}>Database</label>
            <input style={inputStyle} value={conn.database || ""} onChange={(e) => setForm({ ...form, connection: { ...form.connection, database: e.target.value } })} />
          </div>
          <div style={fieldRow}>
            <label style={labelStyle}>User</label>
            <input style={inputStyle} value={conn.user || ""} onChange={(e) => setForm({ ...form, connection: { ...form.connection, user: e.target.value } })} />
          </div>
          <div style={fieldRow}>
            <label style={labelStyle}>Password</label>
            <input style={inputStyle} type="password" value={conn.password || ""} onChange={(e) => setForm({ ...form, connection: { ...form.connection, password: e.target.value } })} />
          </div>
          <button onClick={handleCreate} style={{ ...linkBtn, background: "#2563eb", color: "#fff", border: "none", cursor: "pointer", marginTop: 8 }}>
            Create
          </button>
        </div>
      )}

      {testResult && (
        <div style={{ padding: 12, marginBottom: 16, background: testResult.startsWith("OK") ? "#dcfce7" : "#fef2f2", borderRadius: 6, fontSize: 13 }}>
          {testResult}
        </div>
      )}

      {loading ? <p>Loading...</p> : items.length === 0 ? (
        <p style={{ color: "#666" }}>No data sources configured.</p>
      ) : (
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ borderBottom: "2px solid #e5e7eb" }}>
              <th style={thStyle}>Name</th>
              <th style={thStyle}>Type</th>
              <th style={thStyle}>Database</th>
              <th style={thStyle}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.map((d) => (
              <tr key={d.id} style={{ borderBottom: "1px solid #e5e7eb" }}>
                <td style={tdStyle}>{d.name}</td>
                <td style={tdStyle}>{d.type}</td>
                <td style={tdStyle}>{(d.connection as Record<string, unknown>).database as string || "—"}</td>
                <td style={tdStyle}>
                  <button onClick={() => handleTest(d.id)} style={smallBtn}>Test</button>
                  <button onClick={() => handleDelete(d.id)} style={{ ...smallBtn, color: "#dc2626" }}>Delete</button>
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
const smallBtn: React.CSSProperties = { padding: "4px 10px", marginRight: 4, border: "1px solid #d1d5db", borderRadius: 4, background: "#fff", cursor: "pointer", fontSize: 12 };
const linkBtn: React.CSSProperties = { padding: "8px 16px", borderRadius: 6, border: "1px solid #d1d5db", textDecoration: "none", color: "#333", fontSize: 14 };
const fieldRow: React.CSSProperties = { display: "flex", alignItems: "center", marginBottom: 8, gap: 12 };
const labelStyle: React.CSSProperties = { width: 80, fontSize: 13, fontWeight: 600 };
const inputStyle: React.CSSProperties = { flex: 1, padding: "6px 10px", border: "1px solid #d1d5db", borderRadius: 4, fontSize: 13 };
