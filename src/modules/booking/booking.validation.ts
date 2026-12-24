import { z } from "zod";

const positiveInt = (field: string) =>
  z
    .number({ error: `${field} must be a number` })
    .int(`${field} must be a whole number`)
    .min(1, "Must be at least 1")
    .max(2_147_483_647, `${field} is too large`);

export const createBookingSchema = z.object({
  event_id: positiveInt("Event id"),
  tickets_booked: positiveInt("Tickets booked"),
});

export type CreateBookingInput = z.infer<typeof createBookingSchema>;
