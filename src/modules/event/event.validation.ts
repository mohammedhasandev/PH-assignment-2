import { z } from "zod";

// ISO 8601 date or date-time, e.g. 2026-12-10 or 2026-12-10T10:00:00.000Z
const ISO_DATE_REGEX =
  /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2}(\.\d{1,6})?)?(Z|[+-]\d{2}:?\d{2})?)?$/;

const requiredText = (field: string, max: number) =>
  z
    .string({ error: `${field} is required` })
    .trim()
    .min(1, `${field} is required`)
    .max(max, `${field} must be at most ${max} characters`);

// JS Date silently rolls 2027-02-30 over to March 2, so check the calendar day really exists
const isRealCalendarDate = (value: string) => {
  const [year, month, day] = value.slice(0, 10).split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  );
};

const dateField = z
  .string({ error: "Date is required" })
  .trim()
  .refine(
    (value) =>
      ISO_DATE_REGEX.test(value) && !Number.isNaN(Date.parse(value)) && isRealCalendarDate(value),
    { message: "Date must be a valid ISO 8601 date-time" },
  )
  .transform((value) => new Date(value).toISOString());

const totalSeatsField = z
  .number({ error: "Total seats must be a number" })
  .int("Total seats must be a whole number")
  .positive("Total seats must be greater than 0")
  .max(1_000_000, "Total seats must be at most 1000000");

const priceField = z
  .number({ error: "Price must be a number" })
  .min(0, "Price must be 0 or greater")
  .max(99_999_999.99, "Price is too large")
  .refine((value) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-6, {
    message: "Price can have at most 2 decimal places",
  });

export const createEventSchema = z.object({
  title: requiredText("Title", 255),
  description: requiredText("Description", 5000),
  category: requiredText("Category", 50),
  date: dateField,
  location: requiredText("Location", 255),
  total_seats: totalSeatsField,
  price: priceField,
});

export const eventQuerySchema = z.object({
  search: z
    .string({ error: "Search must be a single text value" })
    .trim()
    .max(100, "Search must be at most 100 characters")
    .optional(),
});

export const updateEventSchema = createEventSchema
  .partial()
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: "At least one field must be provided for update",
  });

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
