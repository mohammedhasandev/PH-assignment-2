import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import AppError from "../utils/AppError";
import { verifyToken, type UserRole } from "../utils/jwt";

const ROLES: UserRole[] = ["attendee", "organizer"];

// accepts both "Authorization: Bearer <token>" and "Authorization: <token>"
const extractToken = (header?: string): string | null => {
  if (!header) return null;
  const value = header.trim();
  const token = /^bearer\s+/i.test(value) ? value.replace(/^bearer\s+/i, "") : value;
  return token.trim() || null;
};

export const auth = (req: Request, _res: Response, next: NextFunction) => {
  const token = extractToken(req.headers.authorization);
  if (!token) {
    return next(new AppError(401, "Authentication token is missing"));
  }

  try {
    const decoded = verifyToken(token);

    if (!Number.isInteger(decoded?.id) || !ROLES.includes(decoded?.role)) {
      return next(new AppError(401, "Invalid authentication token"));
    }

    req.user = { id: decoded.id, role: decoded.role };
    next();
  } catch (err) {
    const message =
      err instanceof jwt.TokenExpiredError
        ? "Authentication token has expired"
        : "Invalid authentication token";
    next(new AppError(401, message));
  }
};

export const authorize =
  (...allowedRoles: UserRole[]) =>
  (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new AppError(401, "Authentication required"));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError(403, "You do not have permission to perform this action"));
    }
    next();
  };
