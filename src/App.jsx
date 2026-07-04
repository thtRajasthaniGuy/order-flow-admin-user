import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import CustomerPage from "./pages/CustomerPage";
import ReviewPage from "./pages/ReviewPage";
import DashboardPage from "./pages/DashboardPage";
import AdminPage from "./pages/AdminPage";

export default function App() {
  return (
    <BrowserRouter>
      <Toaster
        position="bottom-center"
        toastOptions={{
          style: {
            background: "#141d2e",
            color: "#E2E8F0",
            border: "1px solid rgba(255,255,255,0.07)",
            borderRadius: "99px",
            fontSize: "13px",
            fontFamily: "Space Grotesk, sans-serif",
          },
          success: { iconTheme: { primary: "#10B981", secondary: "#141d2e" } },
          error: { iconTheme: { primary: "#EF4444", secondary: "#141d2e" } },
        }}
      />
      <Routes>
        <Route path="/" element={<Navigate to="/admin" replace />} />

        {/* Short URLs */}
        <Route path="/o/:sellerId" element={<CustomerPage />} />
        <Route path="/r/:sellerId" element={<ReviewPage />} />
        <Route path="/d/:slug" element={<DashboardPage />} />

        {/* Legacy long URLs — kept for backward compat */}
        <Route path="/order/:sellerId" element={<CustomerPage />} />
        <Route path="/review/:sellerId" element={<ReviewPage />} />
        <Route path="/dashboard" element={<DashboardPage />} />

        <Route path="/admin" element={<AdminPage />} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
