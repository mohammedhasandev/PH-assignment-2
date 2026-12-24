import { Router } from "express";
import validate from "../../middleware/validate.middleware";
import { authController } from "./auth.controller";
import { signupSchema } from "./auth.validation";

const router = Router();

router.post("/signup", validate({ body: signupSchema }), authController.signup);

export const authRoutes = router;
