import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";
import { Input } from "../ui/Input";

type Project = {
  id: string;
  name: string;
  description?: string | null;
  updatedAt: string;
  createdBy: { id: string; name: string; email: string };
  myRole?: "ADMIN" | "MEMBER";
  _count: { tasks: number; members: number };
};

export function ProjectsPage() {
  const [projects, setProjects] = useState<Project[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    setError(null);
    const data = await api<{ projects: Project[] }>("/api/projects");
    setProjects(data.projects);
  }

  useEffect(() => {
    load().catch((e: any) => setError(e?.message ?? "Failed to load projects"));
  }, []);

  async function createProject(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api("/api/projects", {
        method: "POST",
        json: { name, description: description || undefined },
      });
      setName("");
      setDescription("");
      await load();
    } catch (e: any) {
      setError(e?.message ?? "Failed to create project");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid">
      <div className="pageHead">
        <h1 className="h1">Projects</h1>
        <p className="muted">Create a project and invite members.</p>
      </div>

      <div className="cols">
        <Card>
          <h2 className="h2">Create project</h2>
          <form onSubmit={createProject} className="form">
            <label className="label">
              Name
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Website redesign" />
            </label>
            <label className="label">
              Description (optional)
              <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Short summary" />
            </label>
            {error && <div className="error">{error}</div>}
            <Button disabled={busy || !name.trim()} type="submit">
              {busy ? "Creating…" : "Create"}
            </Button>
          </form>
        </Card>

        <div className="stack">
          <h2 className="h2">Your projects</h2>
          {!projects ? (
            <div className="muted">Loading…</div>
          ) : projects.length === 0 ? (
            <div className="muted">No projects yet.</div>
          ) : (
            <div className="stack">
              {projects.map((p) => (
                <Card key={p.id}>
                  <div className="row">
                    <div className="grow">
                      <div className="row">
                        <div className="h3">{p.name}</div>
                        <span className={`pill ${p.myRole === "ADMIN" ? "admin" : ""}`}>{p.myRole}</span>
                      </div>
                      {p.description && <div className="muted small">{p.description}</div>}
                      <div className="muted small">
                        Members: {p._count.members} · Tasks: {p._count.tasks}
                      </div>
                    </div>
                    <Link className="linkBtn" to={`/projects/${p.id}`}>
                      Open
                    </Link>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

