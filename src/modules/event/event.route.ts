import { Router } from "express";
import { auth, authorize } from "../../middleware/auth.middleware";
import validate from "../../middleware/validate.middleware";
import { idParamSchema } from "../../utils/idParam";
import { eventController } from "./event.controller";
import { createEventSchema, eventQuerySchema, updateEventSchema } from "./event.validation";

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

// ownership is checked in the service (404 first, then 403), so no role guard here
router.patch(
  "/:id",
  auth,
  validate({ params: idParamSchema, body: updateEventSchema }),
  eventController.updateEvent,
);

router.delete("/:id", auth, validate({ params: idParamSchema }), eventController.deleteEvent);

export const eventRoutes = router;
