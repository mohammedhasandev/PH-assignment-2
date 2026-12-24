import pool from "../../config/db";
import type { CreateEventInput } from "./event.validation";

export const EVENT_COLUMNS = `id, title, description, category, date, location, total_seats,
  available_seats, price, organizer_id, created_at, updated_at`;

const createEvent = async (payload: CreateEventInput, organizerId: number) => {
  const { title, description, category, date, location, total_seats, price } = payload;

  // available_seats starts equal to total_seats; organizer comes from the token, never the body
  const result = await pool.query(
    `INSERT INTO events
       (title, description, category, date, location, total_seats, available_seats, price, organizer_id)
     VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
     RETURNING ${EVENT_COLUMNS}`,
    [title, description, category, date, location, total_seats, price, organizerId],
  );

  return result.rows[0];
};

export const eventService = { createEvent };
