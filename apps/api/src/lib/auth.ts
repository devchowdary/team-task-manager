import jwt from "jsonwebtoken";
import { HttpError } from "./errors";

export function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new HttpError(500, `Missing env var: ${name}`);
  return value;
}

export function signAccessToken(payload: { userId: string }) {
  const secret = requireEnv("JWT_SECRET");
  return jwt.sign(payload, secret, { expiresIn: "7d" });
}

export function verifyAccessToken(token: string): { userId: string } {
  const secret = requireEnv("JWT_SECRET");
  const decoded = jwt.verify(token, secret);
  if (!decoded || typeof decoded !== "object" || !("userId" in decoded)) {
    throw new HttpError(401, "Invalid token");
  }
  const userId = (decoded as any).userId;
  if (typeof userId !== "string") throw new HttpError(401, "Invalid token");
  return { userId };
}

