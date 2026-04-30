import { Router } from "express";
import { z } from "zod";
import { prisma } from "../prisma";
import { HttpError } from "../lib/errors";
import { requireAuth } from "../middleware/requireAuth";
import { ProjectRole } from "@prisma/client";

export const projectsRouter = Router();
projectsRouter.use(requireAuth);

async function requireMembership(projectId: string, userId: string) {
  const membership = await prisma.projectMember.findUnique({
    where: { projectId_userId: { projectId, userId } },
    select: { role: true },
  });
  if (!membership) throw new HttpError(403, "Not a member of this project");
  return membership;
}

async function requireAdmin(projectId: string, userId: string) {
  const membership = await requireMembership(projectId, userId);
  if (membership.role !== ProjectRole.ADMIN) throw new HttpError(403, "Admin access required");
}

projectsRouter.get("/", async (req, res) => {
  const userId = req.auth!.userId;
  const projects = await prisma.project.findMany({
    where: { members: { some: { userId } } },
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      name: true,
      description: true,
      createdAt: true,
      updatedAt: true,
      createdBy: { select: { id: true, name: true, email: true } },
      members: {
        where: { userId },
        select: { role: true },
      },
      _count: { select: { tasks: true, members: true } },
    },
  });
  res.json({
    projects: projects.map((p) => ({
      ...p,
      myRole: p.members[0]?.role,
      members: undefined,
    })),
  });
});

const createProjectSchema = z.object({
  name: z.string().min(1).max(200),
  description: z.string().max(2000).optional(),
});

projectsRouter.post("/", async (req, res) => {
  const userId = req.auth!.userId;
  const { name, description } = createProjectSchema.parse(req.body);

  const project = await prisma.project.create({
    data: {
      name,
      description,
      createdById: userId,
      members: { create: { userId, role: ProjectRole.ADMIN } },
    },
    select: {
      id: true,
      name: true,
      description: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  res.status(201).json({ project });
});

projectsRouter.get("/:projectId", async (req, res) => {
  const userId = req.auth!.userId;
  const projectId = z.string().parse(req.params.projectId);
  await requireMembership(projectId, userId);

  const project = await prisma.project.findUnique({
    where: { id: projectId },
    select: {
      id: true,
      name: true,
      description: true,
      createdAt: true,
      updatedAt: true,
      createdBy: { select: { id: true, name: true, email: true } },
      members: {
        orderBy: { joinedAt: "asc" },
        select: {
          role: true,
          user: { select: { id: true, name: true, email: true } },
        },
      },
    },
  });
  if (!project) throw new HttpError(404, "Project not found");

  const myRole =
    project.members.find((m) => m.user.id === userId)?.role ?? ProjectRole.MEMBER;

  res.json({ project: { ...project, myRole } });
});

const addMemberSchema = z.object({
  email: z.string().email().max(320),
});

projectsRouter.post("/:projectId/members", async (req, res) => {
  const userId = req.auth!.userId;
  const projectId = z.string().parse(req.params.projectId);
  await requireAdmin(projectId, userId);

  const { email } = addMemberSchema.parse(req.body);
  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, name: true, email: true },
  });
  if (!user) throw new HttpError(404, "User not found");

  if (user.id === userId) throw new HttpError(400, "You are already a member");

  const membership = await prisma.projectMember
    .create({
      data: { projectId, userId: user.id, role: ProjectRole.MEMBER },
      select: {
        id: true,
        role: true,
        user: { select: { id: true, name: true, email: true } },
      },
    })
    .catch(() => {
      throw new HttpError(409, "User is already a member");
    });

  res.status(201).json({ membership });
});

projectsRouter.delete("/:projectId/members/:memberUserId", async (req, res) => {
  const userId = req.auth!.userId;
  const projectId = z.string().parse(req.params.projectId);
  const memberUserId = z.string().parse(req.params.memberUserId);
  await requireAdmin(projectId, userId);

  if (memberUserId === userId) throw new HttpError(400, "Admin cannot remove self");

  await prisma.projectMember.delete({
    where: { projectId_userId: { projectId, userId: memberUserId } },
  });

  res.status(204).send();
});

