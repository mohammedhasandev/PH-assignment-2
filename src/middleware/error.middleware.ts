import type { NextFunction, Request, Response } from "express";
import AppError, { type ErrorDetail } from "../utils/AppError";

interface ErrorBody {
  success: false;
  message: string;
  errors?: ErrorDetail[];
}

interface PgError extends Error {
  code?: string;
  constraint?: string;
}

interface BodyParserError extends Error {
  type?: string;
  status?: number;
}

// translate known PostgreSQL error codes into safe client errors
const fromPgError = (err: PgError): AppError | null => {
  switch (err.code) {
    case "23505":
      return new AppError(409, "Resource already exists");
    case "23503":
      return new AppError(400, "Referenced resource does not exist");
    case "23514":
    case "23502":
    case "22P02":
    case "22003":
    case "22007":
    case "22008":
      return new AppError(400, "Invalid input data");
    default:
      return null;
  }
};

export const notFoundHandler = (req: Request, _res: Response, next: NextFunction) => {
  next(new AppError(404, `Route not found: ${req.method} ${req.originalUrl}`));
};

export const globalErrorHandler = (
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
) => {
  let error: AppError;

  if (err instanceof AppError) {
    error = err;
  } else if ((err as BodyParserError)?.type === "entity.parse.failed") {
    error = new AppError(400, "Invalid JSON in request body");
  } else if ((err as BodyParserError)?.type === "entity.too.large") {
    error = new AppError(413, "Request body is too large");
  } else {
    error = fromPgError(err as PgError) ?? new AppError(500, "Internal Server Error");
  }

  if (error.statusCode >= 500) {
    console.error(err);
  }

  const body: ErrorBody = { success: false, message: error.message };
  if (error.errors?.length) body.errors = error.errors;

  res.status(error.statusCode).json(body);
};
