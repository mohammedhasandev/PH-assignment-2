import pool from "../../config/db";
import AppError from "../../utils/AppError";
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

// escape LIKE wildcards so user input is matched literally
const escapeLike = (value: string) => value.replace(/[\\%_]/g, (char) => `\\${char}`);

const getAllEvents = async (search?: string) => {
  if (search) {
    const result = await pool.query(
      `SELECT ${EVENT_COLUMNS}
       FROM events
       WHERE title ILIKE $1 OR description ILIKE $1
       ORDER BY created_at DESC, id DESC`,
      [`%${escapeLike(search)}%`],
    );
    return result.rows;
  }

  const result = await pool.query(
    `SELECT ${EVENT_COLUMNS} FROM events ORDER BY created_at DESC, id DESC`,
  );
  return result.rows;
};

const getEventById = async (id: number) => {
  const result = await pool.query(
    `SELECT e.id, e.title, e.description, e.category, e.date, e.location, e.total_seats,
            e.available_seats, e.price, e.organizer_id, e.created_at, e.updated_at,
            u.name AS organizer_name, u.email AS organizer_email
     FROM events e
     JOIN users u ON u.id = e.organizer_id
     WHERE e.id = $1`,
    [id],
  );

  const row = result.rows[0];
  if (!row) {
    throw new AppError(404, "Event not found");
  }

  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    date: row.date,
    location: row.location,
    total_seats: row.total_seats,
    available_seats: row.available_seats,
    price: row.price,
    organizer_id: row.organizer_id,
    organizer: {
      id: row.organizer_id,
      name: row.organizer_name,
      email: row.organizer_email,
    },
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
};

export const eventService = { createEvent, getAllEvents, getEventById };
