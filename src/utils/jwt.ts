import jwt, { type SignOptions } from "jsonwebtoken";
import env from "../config/env";

export type UserRole = "attendee" | "organizer";

export interface JwtPayload {
  id: number;
  role: UserRole;
}

export const signToken = (payload: JwtPayload): string =>
  jwt.sign(payload, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn as SignOptions["expiresIn"],
  });

export const verifyToken = (token: string): JwtPayload =>
  jwt.verify(token, env.jwtSecret) as JwtPayload;
