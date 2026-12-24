import type { Request, Response } from "express";
import sendResponse from "../../utils/sendResponse";
import { authService } from "./auth.service";

const signup = async (req: Request, res: Response) => {
  const user = await authService.signup(req.body);
  sendResponse(res, 201, "User registered successfully", user);
};

const login = async (req: Request, res: Response) => {
  const result = await authService.login(req.body);
  sendResponse(res, 200, "Login successful", result);
};

export const authController = { signup, login };
