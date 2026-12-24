import { Router } from "express";
import { auth, authorize } from "../../middleware/auth.middleware";
import validate from "../../middleware/validate.middleware";
import { eventController } from "./event.controller";
import { createEventSchema } from "./event.validation";

const router = Router();

router.post(
  "/",
  auth,
  authorize("organizer"),
  validate({ body: createEventSchema }),
  eventController.createEvent,
);

export const eventRoutes = router;
