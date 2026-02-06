import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { ReportList } from "./pages/ReportList";
import { ReportBuilder } from "./pages/ReportBuilder";
import { ReportPreview } from "./pages/ReportPreview";
import { DataSourcesPage } from "./pages/DataSourcesPage";

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/reports" replace />} />
        <Route path="/reports" element={<ReportList />} />
        <Route path="/reports/new" element={<ReportBuilder />} />
        <Route path="/reports/:id" element={<ReportBuilder />} />
        <Route path="/reports/:id/preview" element={<ReportPreview />} />
        <Route path="/datasources" element={<DataSourcesPage />} />
      </Routes>
    </BrowserRouter>
  );
}
