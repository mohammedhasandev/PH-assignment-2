import type { Request, Response } from "express";
import sendResponse from "../../utils/sendResponse";
import { bookingService } from "./booking.service";

const createBooking = async (req: Request, res: Response) => {
  const booking = await bookingService.createBooking(req.body, req.user!.id);
  sendResponse(res, 201, "Tickets booked successfully", booking);
};

export const bookingController = { createBooking };
