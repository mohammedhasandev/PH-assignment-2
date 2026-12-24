import type { Request, Response } from "express";
import sendResponse from "../../utils/sendResponse";
import { authService } from "./auth.service";

const signup = async (req: Request, res: Response) => {
  const user = await authService.signup(req.body);
  sendResponse(res, 201, "User registered successfully", user);
};

export const authController = { signup };
