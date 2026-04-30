import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { Button } from "../ui/Button";

export function AppShell() {
  const auth = useAuth();

  return (
    <div className="shell">
      <header className="topbar">
        <div className="brand">Team Task Manager</div>
        <nav className="nav">
          <NavLink to="/dashboard">Dashboard</NavLink>
          <NavLink to="/projects">Projects</NavLink>
        </nav>
        <div className="spacer" />
        <div className="whoami">
          <div className="muted small">{auth.user?.email}</div>
        </div>
        <Button variant="secondary" onClick={() => auth.logout()}>
          Logout
        </Button>
      </header>
      <main className="main">
        <Outlet />
      </main>
    </div>
  );
}

