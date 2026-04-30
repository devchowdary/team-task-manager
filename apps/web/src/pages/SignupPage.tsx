import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import { useAuth, type User } from "../auth/AuthContext";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";
import { Input } from "../ui/Input";

export function SignupPage() {
  const navigate = useNavigate();
  const auth = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const data = await api<{ token: string; user: User }>("/api/auth/signup", {
        method: "POST",
        json: { name, email, password },
      });
      auth.login(data.token, data.user);
      navigate("/dashboard");
    } catch (e: any) {
      setError(e?.message ?? "Signup failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="center">
      <Card>
        <h1 className="title">Create account</h1>
        <p className="muted">Start managing tasks with your team.</p>

        <form onSubmit={onSubmit} className="form">
          <label className="label">
            Name
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" />
          </label>
          <label className="label">
            Email
            <Input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
          </label>
          <label className="label">
            Password (min 8 chars)
            <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </label>
          {error && <div className="error">{error}</div>}
          <Button disabled={busy} type="submit">
            {busy ? "Creating…" : "Create account"}
          </Button>
        </form>

        <p className="muted small">
          Already have an account? <Link to="/login">Login</Link>
        </p>
      </Card>
    </div>
  );
}

