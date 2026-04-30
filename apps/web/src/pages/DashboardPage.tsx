import { useEffect, useState } from "react";
import { api } from "../lib/api";
import { Card } from "../ui/Card";

type Overview = {
  totalTasksAssignedToMe: number;
  tasksByStatusAssignedToMe: Record<"TODO" | "IN_PROGRESS" | "DONE", number>;
  overdueTasksAssignedToMe: number;
  tasksPerUser:
    | Array<{ userId: string | null; name: string | null; email: string | null; count: number }>
    | null;
};

export function DashboardPage() {
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setError(null);
      try {
        const d = await api<Overview>("/api/dashboard/overview");
        if (!cancelled) setData(d);
      } catch (e: any) {
        if (!cancelled) setError(e?.message ?? "Failed to load dashboard");
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const styles = {
    grid: {
      display: "grid",
      gap: "16px",
    },
    pageHead: {
      marginBottom: "8px",
    },
    cards: {
      display: "grid",
      gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
      gap: "16px",
      marginTop: "16px",
    },
    kpi: {
      padding: "12px",
    },
    kpiLabel: {
      fontSize: "14px",
      color: "#666",
      marginBottom: "4px",
    },
    kpiValue: {
      fontSize: "24px",
      fontWeight: "bold",
    },
    stack: {
      display: "flex",
      flexDirection: "column" as const,
      gap: "4px",
      fontSize: "14px",
    },
    error: {
      color: "red",
    },
    muted: {
      color: "#777",
    },
  };

  return (
    <div style={styles.grid}>
      <div style={styles.pageHead}>
        <h1>Dashboard</h1>
        <p style={styles.muted}>Your assigned work summary.</p>
      </div>

      {error && <div style={styles.error}>{error}</div>}

      {!data ? (
        <div style={styles.muted}>Loading…</div>
      ) : (
        <div style={styles.cards}>
          <Card>
            <div style={styles.kpi}>
              <div style={styles.kpiLabel}>Total assigned to me</div>
              <div style={styles.kpiValue}>{data.totalTasksAssignedToMe}</div>
            </div>
          </Card>

          <Card>
            <div style={styles.kpi}>
              <div style={styles.kpiLabel}>Overdue (not done)</div>
              <div style={styles.kpiValue}>{data.overdueTasksAssignedToMe}</div>
            </div>
          </Card>

          <Card>
            <div style={styles.kpi}>
              <div style={styles.kpiLabel}>By status</div>
              <div style={styles.stack}>
                <div>To Do: {data.tasksByStatusAssignedToMe.TODO}</div>
                <div>In Progress: {data.tasksByStatusAssignedToMe.IN_PROGRESS}</div>
                <div>Done: {data.tasksByStatusAssignedToMe.DONE}</div>
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}