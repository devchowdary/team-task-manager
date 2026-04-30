import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "./AuthContext";

export function RequireAuth() {
  const auth = useAuth();
  if (!auth.token || !auth.user) return <Navigate to="/login" replace />;
  return <Outlet />;
}

