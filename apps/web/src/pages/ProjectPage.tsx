import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../lib/api";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";
import { Input } from "../ui/Input";
import { Select } from "../ui/Select";

type ProjectDetails = {
  id: string;
  name: string;
  description?: string | null;
  myRole: "ADMIN" | "MEMBER";
  members: Array<{ role: "ADMIN" | "MEMBER"; user: { id: string; name: string; email: string } }>;
};

type Task = {
  id: string;
  title: string;
  description?: string | null;
  dueDate?: string | null;
  priority: "LOW" | "MEDIUM" | "HIGH";
  status: "TODO" | "IN_PROGRESS" | "DONE";
  assignee: { id: string; name: string; email: string } | null;
  createdBy: { id: string; name: string; email: string };
};

export function ProjectPage() {
  const { projectId } = useParams();
  const [project, setProject] = useState<ProjectDetails | null>(null);
  const [tasks, setTasks] = useState<Task[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const isAdmin = project?.myRole === "ADMIN";

  async function load() {
    if (!projectId) return;
    setError(null);
    const [p, t] = await Promise.all([
      api<{ project: ProjectDetails }>(`/api/projects/${projectId}`),
      api<{ tasks: Task[] }>(`/api/projects/${projectId}/tasks`),
    ]);
    setProject(p.project);
    setTasks(t.tasks);
  }

  useEffect(() => {
    load().catch((e: any) => setError(e?.message ?? "Failed to load project"));
  }, [projectId]);

  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteBusy, setInviteBusy] = useState(false);

  async function addMember(e: React.FormEvent) {
    e.preventDefault();
    if (!projectId) return;
    setInviteBusy(true);
    setError(null);
    try {
      await api(`/api/projects/${projectId}/members`, { method: "POST", json: { email: inviteEmail } });
      setInviteEmail("");
      await load();
    } catch (e: any) {
      setError(e?.message ?? "Failed to add member");
    } finally {
      setInviteBusy(false);
    }
  }

  const [taskTitle, setTaskTitle] = useState("");
  const [taskDesc, setTaskDesc] = useState("");
  const [taskDue, setTaskDue] = useState("");
  const [taskPriority, setTaskPriority] = useState<"LOW" | "MEDIUM" | "HIGH">("MEDIUM");
  const [taskAssigneeId, setTaskAssigneeId] = useState<string>("");
  const [taskBusy, setTaskBusy] = useState(false);

  async function createTask(e: React.FormEvent) {
    e.preventDefault();
    if (!projectId) return;
    setTaskBusy(true);
    setError(null);
    try {
      await api(`/api/projects/${projectId}/tasks`, {
        method: "POST",
        json: {
          title: taskTitle,
          description: taskDesc || undefined,
          dueDate: taskDue ? new Date(taskDue).toISOString() : undefined,
          priority: taskPriority,
          assigneeId: taskAssigneeId || null,
        },
      });
      setTaskTitle("");
      setTaskDesc("");
      setTaskDue("");
      setTaskPriority("MEDIUM");
      setTaskAssigneeId("");
      await load();
    } catch (e: any) {
      setError(e?.message ?? "Failed to create task");
    } finally {
      setTaskBusy(false);
    }
  }

  async function updateTaskStatus(taskId: string, status: Task["status"]) {
    if (!projectId) return;
    setError(null);
    try {
      await api(`/api/projects/${projectId}/tasks/${taskId}`, { method: "PATCH", json: { status } });
      await load();
    } catch (e: any) {
      setError(e?.message ?? "Failed to update task");
    }
  }

  if (!projectId) return <div className="muted">Missing project id</div>;

  return (
    <div className="grid">
      <div className="pageHead">
        <div className="row">
          <div className="grow">
            <h1 className="h1">{project?.name ?? "Project"}</h1>
            {project?.description && <p className="muted">{project.description}</p>}
          </div>
          <Link className="linkBtn" to="/projects">
            Back
          </Link>
        </div>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="cols">
        <div className="stack">
          <Card>
            <div className="row">
              <h2 className="h2 grow">Members</h2>
              {project && <span className={`pill ${isAdmin ? "admin" : ""}`}>{project.myRole}</span>}
            </div>
            {!project ? (
              <div className="muted">Loading…</div>
            ) : (
              <div className="stack small">
                {project.members.map((m) => (
                  <div className="row" key={m.user.id}>
                    <div className="grow">
                      <div className="h3">{m.user.name}</div>
                      <div className="muted small">{m.user.email}</div>
                    </div>
                    <span className={`pill ${m.role === "ADMIN" ? "admin" : ""}`}>{m.role}</span>
                  </div>
                ))}
              </div>
            )}
            {isAdmin && (
              <form onSubmit={addMember} className="form">
                <label className="label">
                  Invite by email
                  <Input value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} placeholder="member@example.com" />
                </label>
                <Button disabled={inviteBusy || !inviteEmail.trim()} type="submit">
                  {inviteBusy ? "Adding…" : "Add member"}
                </Button>
              </form>
            )}
          </Card>

          {isAdmin && (
            <Card>
              <h2 className="h2">Create task</h2>
              <form onSubmit={createTask} className="form">
                <label className="label">
                  Title
                  <Input value={taskTitle} onChange={(e) => setTaskTitle(e.target.value)} placeholder="Task title" />
                </label>
                <label className="label">
                  Description
                  <Input value={taskDesc} onChange={(e) => setTaskDesc(e.target.value)} placeholder="Optional details" />
                </label>
                <div className="row">
                  <label className="label grow">
                    Due date
                    <Input type="date" value={taskDue} onChange={(e) => setTaskDue(e.target.value)} />
                  </label>
                  <label className="label grow">
                    Priority
                    <Select value={taskPriority} onChange={(e) => setTaskPriority(e.target.value as any)}>
                      <option value="LOW">Low</option>
                      <option value="MEDIUM">Medium</option>
                      <option value="HIGH">High</option>
                    </Select>
                  </label>
                </div>
                <label className="label">
                  Assignee
                  <Select value={taskAssigneeId} onChange={(e) => setTaskAssigneeId(e.target.value)}>
                    <option value="">Unassigned</option>
                    {project?.members.map((m) => (
                      <option key={m.user.id} value={m.user.id}>
                        {m.user.name} ({m.user.email})
                      </option>
                    ))}
                  </Select>
                </label>
                <Button disabled={taskBusy || !taskTitle.trim()} type="submit">
                  {taskBusy ? "Creating…" : "Create task"}
                </Button>
              </form>
            </Card>
          )}
        </div>

        <Card>
          <h2 className="h2">{isAdmin ? "All tasks" : "My tasks"}</h2>
          {!tasks ? (
            <div className="muted">Loading…</div>
          ) : tasks.length === 0 ? (
            <div className="muted">No tasks yet.</div>
          ) : (
            <div className="stack">
              {tasks.map((t) => (
                <div className="task" key={t.id}>
                  <div className="row">
                    <div className="grow">
                      <div className="row">
                        <div className="h3">{t.title}</div>
                        <span className={`pill pri ${t.priority.toLowerCase()}`}>{t.priority}</span>
                      </div>
                      {t.description && <div className="muted small">{t.description}</div>}
                      <div className="muted small">
                        Assignee: {t.assignee ? `${t.assignee.name} (${t.assignee.email})` : "Unassigned"}
                        {t.dueDate ? ` · Due: ${new Date(t.dueDate).toLocaleDateString()}` : ""}
                      </div>
                    </div>
                    <Select value={t.status} onChange={(e) => updateTaskStatus(t.id, e.target.value as any)}>
                      <option value="TODO">To Do</option>
                      <option value="IN_PROGRESS">In Progress</option>
                      <option value="DONE">Done</option>
                    </Select>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

