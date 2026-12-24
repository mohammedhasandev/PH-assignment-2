import { z } from "zod";

const MAX_INT = 2_147_483_647; // PostgreSQL INTEGER upper bound

// path ids must be positive integers, e.g. /events/12
export const idParamSchema = z.object({
  id: z
    .string()
    .regex(/^\d+$/, "Id must be a positive integer")
    .transform(Number)
    .refine((id) => id > 0 && id <= MAX_INT, { message: "Id must be a positive integer" }),
});
