import { Router } from "express";
import { auth, authorize } from "../../middleware/auth.middleware";
import validate from "../../middleware/validate.middleware";
import { idParamSchema } from "../../utils/idParam";
import { eventController } from "./event.controller";
import { createEventSchema, eventQuerySchema } from "./event.validation";

const router = Router();

router.get("/", validate({ query: eventQuerySchema }), eventController.getAllEvents);
router.get("/:id", validate({ params: idParamSchema }), eventController.getEventById);

router.post(
  "/",
  auth,
  authorize("organizer"),
  validate({ body: createEventSchema }),
  eventController.createEvent,
);

export const eventRoutes = router;
