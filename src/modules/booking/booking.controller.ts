import type { Request, Response } from "express";
import sendResponse from "../../utils/sendResponse";
import { bookingService } from "./booking.service";

const createBooking = async (req: Request, res: Response) => {
  const booking = await bookingService.createBooking(req.body, req.user!.id);
  sendResponse(res, 201, "Tickets booked successfully", booking);
};

const getMyBookings = async (req: Request, res: Response) => {
  const bookings = await bookingService.getMyBookings(req.user!.id);
  sendResponse(res, 200, "Bookings retrieved successfully", bookings);
};

const cancelBooking = async (req: Request, res: Response) => {
  const booking = await bookingService.cancelBooking(Number(req.params.id), req.user!.id);
  sendResponse(res, 200, "Booking cancelled successfully", booking);
};

export const bookingController = { createBooking, getMyBookings, cancelBooking };
