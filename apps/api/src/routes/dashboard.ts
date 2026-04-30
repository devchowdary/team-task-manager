import { Router } from "express";
import { z } from "zod";
import { prisma } from "../prisma";
import { requireAuth } from "../middleware/requireAuth";
import { ProjectRole, TaskStatus } from "@prisma/client";
import { HttpError } from "../lib/errors";

export const dashboardRouter = Router();
dashboardRouter.use(requireAuth);

dashboardRouter.get("/overview", async (req, res) => {
  const userId = req.auth!.userId;
  const projectId = z.string().optional().parse(req.query.projectId);
  const now = new Date();

  // Personal overview (always available)
  const baseWhere =
    projectId
      ? { projectId, assigneeId: userId }
      : { assigneeId: userId, project: { members: { some: { userId } } } };

  const [totalAssigned, byStatus, overdueAssigned] = await Promise.all([
    prisma.task.count({ where: baseWhere }),
    prisma.task.groupBy({
      by: ["status"],
      where: baseWhere,
      _count: { _all: true },
    }),
    prisma.task.count({
      where: { ...baseWhere, dueDate: { lt: now }, status: { not: TaskStatus.DONE } },
    }),
  ]);

  let tasksPerUser: Array<{ userId: string | null; name: string | null; email: string | null; count: number }> | null =
    null;

  if (projectId) {
    const membership = await prisma.projectMember.findUnique({
      where: { projectId_userId: { projectId, userId } },
      select: { role: true },
    });
    if (!membership) throw new HttpError(403, "Not a member of this project");

    if (membership.role === ProjectRole.ADMIN) {
      const grouped = await prisma.task.groupBy({
        by: ["assigneeId"],
        where: { projectId },
        _count: { _all: true },
      });

      const assigneeIds = grouped.map((g) => g.assigneeId).filter(Boolean) as string[];
      const users = assigneeIds.length
        ? await prisma.user.findMany({
            where: { id: { in: assigneeIds } },
            select: { id: true, name: true, email: true },
          })
        : [];

      const userMap = new Map(users.map((u) => [u.id, u]));
      tasksPerUser = grouped
        .map((g) => {
          const u = g.assigneeId ? userMap.get(g.assigneeId) : null;
          return {
            userId: g.assigneeId,
            name: u?.name ?? null,
            email: u?.email ?? null,
            count: g._count._all,
          };
        })
        .sort((a, b) => b.count - a.count);
    }
  }

  const byStatusMap: Record<TaskStatus, number> = {
    TODO: 0,
    IN_PROGRESS: 0,
    DONE: 0,
  };
  for (const row of byStatus) byStatusMap[row.status] = row._count._all;

  res.json({
    totalTasksAssignedToMe: totalAssigned,
    tasksByStatusAssignedToMe: byStatusMap,
    overdueTasksAssignedToMe: overdueAssigned,
    tasksPerUser, // only for admin + projectId
  });
});

