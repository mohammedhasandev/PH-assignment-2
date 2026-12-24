import type { NextFunction, Request, Response } from "express";
import { z, type ZodType } from "zod";
import AppError, { type ErrorDetail } from "../utils/AppError";

interface ValidationSchemas {
  body?: ZodType;
  params?: ZodType;
  query?: ZodType;
}

const toErrorDetails = (error: z.ZodError, source: string): ErrorDetail[] =>
  error.issues.map((issue) => ({
    field: issue.path.length ? issue.path.join(".") : source,
    message: issue.message,
  }));

// Validates request parts against zod schemas.
// Only req.body is replaced with the parsed value, because req.query is a read-only getter in Express 5.
const validate =
  (schemas: ValidationSchemas) => (req: Request, _res: Response, next: NextFunction) => {
    const errors: ErrorDetail[] = [];

    if (schemas.params) {
      const result = schemas.params.safeParse(req.params);
      if (!result.success) errors.push(...toErrorDetails(result.error, "params"));
    }

    if (schemas.query) {
      const result = schemas.query.safeParse(req.query);
      if (!result.success) errors.push(...toErrorDetails(result.error, "query"));
    }

    if (schemas.body) {
      const result = schemas.body.safeParse(req.body ?? {});
      if (result.success) {
        req.body = result.data;
      } else {
        errors.push(...toErrorDetails(result.error, "body"));
      }
    }

    if (errors.length) {
      return next(new AppError(400, "Validation Error", errors));
    }

    next();
  };

export default validate;
