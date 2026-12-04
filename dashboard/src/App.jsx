import { Navigate, Route, Routes } from "react-router";
import Layout from "./components/Layout.jsx";
import TraceListPage from "./pages/TraceListPage.jsx";
import TraceDetailPage from "./pages/TraceDetailPage.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";

/** Routes from docs/UI_SPEC.md. `/` goes to `/traces` until the Overview exists (T21). */
export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Navigate to="/traces" replace />} />
        <Route path="traces" element={<TraceListPage />} />
        <Route path="traces/:id" element={<TraceDetailPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
