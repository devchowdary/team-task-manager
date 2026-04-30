import { Router } from "express";
import { z } from "zod";
import { prisma } from "../prisma";
import { HttpError } from "../lib/errors";
import { requireAuth } from "../middleware/requireAuth";
import { ProjectRole, TaskPriority, TaskStatus } from "@prisma/client";

export const tasksRouter = Router({ mergeParams: true });
tasksRouter.use(requireAuth);

async function getRole(projectId: string, userId: string) {
  const membership = await prisma.projectMember.findUnique({
    where: { projectId_userId: { projectId, userId } },
    select: { role: true },
  });
  if (!membership) throw new HttpError(403, "Not a member of this project");
  return membership.role;
}

async function ensureAssigneeIsMember(projectId: string, assigneeId: string | null) {
  if (!assigneeId) return;
  const m = await prisma.projectMember.findUnique({
    where: { projectId_userId: { projectId, userId: assigneeId } },
    select: { id: true },
  });
  if (!m) throw new HttpError(400, "Assignee must be a project member");
}

tasksRouter.get("/", async (req, res) => {
  const userId = req.auth!.userId;
  const projectId = z.string().parse((req.params as any).projectId);
  const role = await getRole(projectId, userId);

  const tasks = await prisma.task.findMany({
    where:
      role === ProjectRole.ADMIN
        ? { projectId }
        : { projectId, assigneeId: userId },
    orderBy: [{ status: "asc" }, { dueDate: "asc" }, { updatedAt: "desc" }],
    select: {
      id: true,
      title: true,
      description: true,
      dueDate: true,
      priority: true,
      status: true,
      createdAt: true,
      updatedAt: true,
      assignee: { select: { id: true, name: true, email: true } },
      createdBy: { select: { id: true, name: true, email: true } },
    },
  });

  res.json({ tasks, scope: role === ProjectRole.ADMIN ? "PROJECT" : "ASSIGNED_TO_ME" });
});

const createTaskSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(4000).optional(),
  dueDate: z.coerce.date().optional(),
  priority: z.nativeEnum(TaskPriority).optional(),
  assigneeId: z.string().optional().nullable(),
});

tasksRouter.post("/", async (req, res) => {
  const userId = req.auth!.userId;
  const projectId = z.string().parse((req.params as any).projectId);
  const role = await getRole(projectId, userId);
  if (role !== ProjectRole.ADMIN) throw new HttpError(403, "Admin access required");

  const { title, description, dueDate, priority, assigneeId } = createTaskSchema.parse(req.body);
  await ensureAssigneeIsMember(projectId, assigneeId ?? null);

  const task = await prisma.task.create({
    data: {
      projectId,
      title,
      description,
      dueDate,
      priority: priority ?? TaskPriority.MEDIUM,
      assigneeId: assigneeId ?? null,
      createdById: userId,
    },
    select: {
      id: true,
      title: true,
      description: true,
      dueDate: true,
      priority: true,
      status: true,
      createdAt: true,
      updatedAt: true,
      assignee: { select: { id: true, name: true, email: true } },
      createdBy: { select: { id: true, name: true, email: true } },
    },
  });

  res.status(201).json({ task });
});

const updateTaskAdminSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().max(4000).nullable().optional(),
  dueDate: z.coerce.date().nullable().optional(),
  priority: z.nativeEnum(TaskPriority).optional(),
  status: z.nativeEnum(TaskStatus).optional(),
  assigneeId: z.string().nullable().optional(),
});

const updateTaskMemberSchema = z.object({
  status: z.nativeEnum(TaskStatus),
});

tasksRouter.patch("/:taskId", async (req, res) => {
  const userId = req.auth!.userId;
  const projectId = z.string().parse((req.params as any).projectId);
  const taskId = z.string().parse(req.params.taskId);
  const role = await getRole(projectId, userId);

  const task = await prisma.task.findUnique({
    where: { id: taskId },
    select: { id: true, projectId: true, assigneeId: true },
  });
  if (!task || task.projectId !== projectId) throw new HttpError(404, "Task not found");

  if (role === ProjectRole.ADMIN) {
    const patch = updateTaskAdminSchema.parse(req.body);
    await ensureAssigneeIsMember(projectId, patch.assigneeId ?? null);

    const updated = await prisma.task.update({
      where: { id: taskId },
      data: {
        title: patch.title,
        description: patch.description === undefined ? undefined : patch.description,
        dueDate: patch.dueDate === undefined ? undefined : patch.dueDate,
        priority: patch.priority,
        status: patch.status,
        assigneeId: patch.assigneeId === undefined ? undefined : patch.assigneeId,
      },
      select: {
        id: true,
        title: true,
        description: true,
        dueDate: true,
        priority: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        assignee: { select: { id: true, name: true, email: true } },
        createdBy: { select: { id: true, name: true, email: true } },
      },
    });
    return res.json({ task: updated });
  }

  // MEMBER: can update status for assigned tasks only
  if (task.assigneeId !== userId) throw new HttpError(403, "You can update only assigned tasks");

  const patch = updateTaskMemberSchema.parse(req.body);
  const updated = await prisma.task.update({
    where: { id: taskId },
    data: { status: patch.status },
    select: {
      id: true,
      title: true,
      description: true,
      dueDate: true,
      priority: true,
      status: true,
      createdAt: true,
      updatedAt: true,
      assignee: { select: { id: true, name: true, email: true } },
      createdBy: { select: { id: true, name: true, email: true } },
    },
  });
  return res.json({ task: updated });
});

tasksRouter.delete("/:taskId", async (req, res) => {
  const userId = req.auth!.userId;
  const projectId = z.string().parse((req.params as any).projectId);
  const taskId = z.string().parse(req.params.taskId);
  const role = await getRole(projectId, userId);
  if (role !== ProjectRole.ADMIN) throw new HttpError(403, "Admin access required");

  const task = await prisma.task.findUnique({ where: { id: taskId }, select: { projectId: true } });
  if (!task || task.projectId !== projectId) throw new HttpError(404, "Task not found");

  await prisma.task.delete({ where: { id: taskId } });
  res.status(204).send();
});

