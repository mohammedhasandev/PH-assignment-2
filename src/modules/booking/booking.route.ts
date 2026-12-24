import { Router } from "express";
import { auth, authorize } from "../../middleware/auth.middleware";
import validate from "../../middleware/validate.middleware";
import { idParamSchema } from "../../utils/idParam";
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

router.get("/", auth, bookingController.getMyBookings);

router.patch(
  "/:id/cancel",
  auth,
  validate({ params: idParamSchema }),
  bookingController.cancelBooking,
);

export const bookingRoutes = router;
