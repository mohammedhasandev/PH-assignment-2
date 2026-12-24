import bcrypt from "bcryptjs";
import pool from "../../config/db";
import AppError from "../../utils/AppError";
import { signToken } from "../../utils/jwt";
import type { LoginInput, SignupInput } from "./auth.validation";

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

const login = async (payload: LoginInput) => {
  const { email, password } = payload;

  const result = await pool.query(
    "SELECT id, name, email, password, role FROM users WHERE email = $1",
    [email],
  );
  const user = result.rows[0];

  // same message for unknown email and wrong password, so accounts cannot be enumerated
  const isMatch = user ? await bcrypt.compare(password, user.password) : false;
  if (!user || !isMatch) {
    throw new AppError(401, "Invalid email or password");
  }

  const token = signToken({ id: user.id, role: user.role });

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
};

export const authService = { signup, login };
