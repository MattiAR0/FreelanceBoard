import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { AdminLayout } from "@/components/AdminLayout";
import { ClientLayout } from "@/components/ClientLayout";
import { LoginPage } from "@/pages/LoginPage";
import { DashboardPage } from "@/pages/DashboardPage";
import { ProjectPage } from "@/pages/ProjectPage";
import { ClientsPage } from "@/pages/ClientsPage";
import { ClientPortalPage } from "@/pages/ClientPortalPage";
import { ClientPublicPage } from "@/pages/ClientPublicPage";

function FreelancerRoute({ children }: { children: React.ReactNode }) {
  const { user, role, loading } = useAuth();
  if (loading) return <Spinner />;
  if (!user) return <Navigate to="/login" replace />;
  if (role === "client") return <Navigate to="/portal" replace />;
  return <AdminLayout>{children}</AdminLayout>;
}

function ClientRoute({ children }: { children: React.ReactNode }) {
  const { user, role, loading } = useAuth();
  if (loading) return <Spinner />;
  if (!user) return <Navigate to="/login" replace />;
  if (role === "freelancer") return <Navigate to="/dashboard" replace />;
  return <ClientLayout>{children}</ClientLayout>;
}

function Spinner() {
  return (
    <div className="flex h-screen items-center justify-center bg-[#f8f7f4]">
      <div className="h-6 w-6 animate-spin rounded-full border-[3px] border-amber-400 border-t-transparent" />
    </div>
  );
}

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      {/* Freelancer routes */}
      <Route path="/dashboard" element={<FreelancerRoute><DashboardPage /></FreelancerRoute>} />
      <Route path="/proyecto/:id" element={<FreelancerRoute><ProjectPage /></FreelancerRoute>} />
      <Route path="/clientes" element={<FreelancerRoute><ClientsPage /></FreelancerRoute>} />

      {/* Client portal */}
      <Route path="/portal" element={<ClientRoute><ClientPortalPage /></ClientRoute>} />

      {/* Public (no auth) */}
      <Route path="/cliente/:token" element={<ClientPublicPage />} />

      <Route path="*" element={<DefaultRedirect />} />
    </Routes>
  );
}

function DefaultRedirect() {
  const { user, role, loading } = useAuth();
  if (loading) return <Spinner />;
  if (!user) return <Navigate to="/login" replace />;
  if (role === "client") return <Navigate to="/portal" replace />;
  return <Navigate to="/dashboard" replace />;
}
