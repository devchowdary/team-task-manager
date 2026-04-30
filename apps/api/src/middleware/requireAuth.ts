import type { NextFunction, Request, Response } from "express";
import { HttpError } from "../lib/errors";
import { verifyAccessToken } from "../lib/auth";

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.header("authorization");
  if (!header) throw new HttpError(401, "Missing Authorization header");
  const [kind, token] = header.split(" ");
  if (kind !== "Bearer" || !token) throw new HttpError(401, "Invalid auth header");
  const { userId } = verifyAccessToken(token);
  req.auth = { userId };
  next();
}

