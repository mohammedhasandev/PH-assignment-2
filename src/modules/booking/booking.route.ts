import { Router } from "express";
import { auth, authorize } from "../../middleware/auth.middleware";
import validate from "../../middleware/validate.middleware";
import { bookingController } from "./booking.controller";
import { createBookingSchema } from "./booking.validation";

const router = Router();

router.post(
  "/",
  auth,
  authorize("attendee", "organizer"),
  validate({ body: createBookingSchema }),
  bookingController.createBooking,
);

export const bookingRoutes = router;
