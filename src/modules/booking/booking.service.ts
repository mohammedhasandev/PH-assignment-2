import AppError from "../../utils/AppError";
import withTransaction from "../../utils/withTransaction";
import type { CreateBookingInput } from "./booking.validation";

export const BOOKING_COLUMNS = `id, event_id, attendee_id, tickets_booked, total_price, status,
  created_at, updated_at`;

const createBooking = async (payload: CreateBookingInput, userId: number) =>
  withTransaction(async (client) => {
    const { event_id, tickets_booked } = payload;

    // lock the event row so two people cannot buy the same last seats
    const found = await client.query(
      "SELECT id, organizer_id, date, available_seats FROM events WHERE id = $1 FOR UPDATE",
      [event_id],
    );
    const event = found.rows[0];

    if (!event) {
      throw new AppError(404, "Event not found");
    }
    if (event.organizer_id === userId) {
      throw new AppError(403, "Organizers cannot book tickets for their own events");
    }
    if (new Date(event.date).getTime() <= Date.now()) {
      throw new AppError(400, "Cannot book tickets for an event that has already started");
    }
    if (event.available_seats < tickets_booked) {
      throw new AppError(400, "Insufficient available seats for this event");
    }

    await client.query(
      "UPDATE events SET available_seats = available_seats - $1 WHERE id = $2",
      [tickets_booked, event_id],
    );

    // total_price is calculated in SQL on NUMERIC values to avoid float rounding
    const result = await client.query(
      `INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price)
       SELECT id, $2::int, $3::int, price * $3::int FROM events WHERE id = $1
       RETURNING ${BOOKING_COLUMNS}`,
      [event_id, userId, tickets_booked],
    );

    return result.rows[0];
  });

export const bookingService = { createBooking };
