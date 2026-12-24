import bcrypt from "bcryptjs";
import pool from "../../config/db";
import AppError from "../../utils/AppError";
import type { SignupInput } from "./auth.validation";

const SALT_ROUNDS = 10;

const signup = async (payload: SignupInput) => {
  const { name, email, password, role } = payload;

  const existing = await pool.query("SELECT id FROM users WHERE email = $1", [email]);
  if (existing.rowCount) {
    throw new AppError(409, "Email is already registered");
  }

  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

  const result = await pool.query(
    `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, role, created_at, updated_at`,
    [name, email, hashedPassword, role],
  );

  return result.rows[0];
};

export const authService = { signup };
