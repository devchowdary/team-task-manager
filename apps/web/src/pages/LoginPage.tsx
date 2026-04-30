import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import { useAuth, type User } from "../auth/AuthContext";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";
import { Input } from "../ui/Input";

export function LoginPage() {
  const navigate = useNavigate();
  const auth = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const data = await api<{ token: string; user: User }>("/api/auth/login", {
        method: "POST",
        json: { email, password },
      });
      auth.login(data.token, data.user);
      navigate("/dashboard");
    } catch (e: any) {
      setError(e?.message ?? "Login failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="center">
      <Card>
        <h1 className="title">Team Task Manager</h1>
        <p className="muted">Login to manage projects and tasks.</p>

        <form onSubmit={onSubmit} className="form">
          <label className="label">
            Email
            <Input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
          </label>
          <label className="label">
            Password
            <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </label>
          {error && <div className="error">{error}</div>}
          <Button disabled={busy} type="submit">
            {busy ? "Logging in…" : "Login"}
          </Button>
        </form>

        <p className="muted small">
          No account? <Link to="/signup">Create one</Link>
        </p>
      </Card>
    </div>
  );
}

