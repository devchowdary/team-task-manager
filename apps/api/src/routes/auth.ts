import { Router } from "express";
import bcrypt from "bcrypt";
import { z } from "zod";
import { prisma } from "../prisma";
import { HttpError } from "../lib/errors";
import { signAccessToken } from "../lib/auth";
import { requireAuth } from "../middleware/requireAuth";

export const authRouter = Router();

const signupSchema = z.object({
  name: z.string().min(1).max(100),
  email: z.string().email().max(320),
  password: z.string().min(8).max(200),
});

authRouter.post("/signup", async (req, res) => {
  const { name, email, password } = signupSchema.parse(req.body);

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw new HttpError(409, "Email already in use");

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await prisma.user.create({
    data: { name, email, passwordHash },
    select: { id: true, name: true, email: true, createdAt: true },
  });

  const token = signAccessToken({ userId: user.id });
  res.json({ token, user });
});

const loginSchema = z.object({
  email: z.string().email().max(320),
  password: z.string().min(1).max(200),
});

authRouter.post("/login", async (req, res) => {
  const { email, password } = loginSchema.parse(req.body);

  const userWithHash = await prisma.user.findUnique({
    where: { email },
    select: { id: true, name: true, email: true, passwordHash: true, createdAt: true },
  });
  if (!userWithHash) throw new HttpError(401, "Invalid email or password");

  const ok = await bcrypt.compare(password, userWithHash.passwordHash);
  if (!ok) throw new HttpError(401, "Invalid email or password");

  const token = signAccessToken({ userId: userWithHash.id });
  const { passwordHash: _ph, ...user } = userWithHash;
  res.json({ token, user });
});

authRouter.get("/me", requireAuth, async (req, res) => {
  const userId = req.auth!.userId;
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true, createdAt: true },
  });
  if (!user) throw new HttpError(401, "User not found");
  res.json({ user });
});

