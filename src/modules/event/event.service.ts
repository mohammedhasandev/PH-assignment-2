import pool from "../../config/db";
import AppError from "../../utils/AppError";
import withTransaction from "../../utils/withTransaction";
import type { CreateEventInput, UpdateEventInput } from "./event.validation";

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

// columns an organizer may change; anything else in the body is ignored
const UPDATABLE_FIELDS = [
  "title",
  "description",
  "category",
  "date",
  "location",
  "total_seats",
  "price",
] as const;

const updateEvent = async (id: number, userId: number, payload: UpdateEventInput) =>
  withTransaction(async (client) => {
    // lock the row so concurrent bookings cannot change seats mid-update
    const found = await client.query(
      "SELECT id, organizer_id FROM events WHERE id = $1 FOR UPDATE",
      [id],
    );
    const event = found.rows[0];

    if (!event) {
      throw new AppError(404, "Event not found");
    }
    if (event.organizer_id !== userId) {
      throw new AppError(403, "You can only update your own events");
    }

    const setClauses: string[] = [];
    const values: unknown[] = [];

    for (const field of UPDATABLE_FIELDS) {
      if (payload[field] !== undefined) {
        values.push(payload[field]);
        setClauses.push(`${field} = $${values.length}`);
      }
    }

    if (payload.total_seats !== undefined) {
      const soldResult = await client.query(
        `SELECT COALESCE(SUM(tickets_booked), 0)::int AS sold
         FROM bookings
         WHERE event_id = $1 AND status = 'confirmed'`,
        [id],
      );
      const sold: number = soldResult.rows[0].sold;
      const availableSeats = payload.total_seats - sold;

      if (availableSeats < 0) {
        throw new AppError(
          400,
          `Total seats cannot be less than tickets already sold (${sold})`,
        );
      }

      values.push(availableSeats);
      setClauses.push(`available_seats = $${values.length}`);
    }

    values.push(id);
    const result = await client.query(
      `UPDATE events SET ${setClauses.join(", ")}
       WHERE id = $${values.length}
       RETURNING ${EVENT_COLUMNS}`,
      values,
    );

    return result.rows[0];
  });

const deleteEvent = async (id: number, userId: number) =>
  withTransaction(async (client) => {
    // lock the row so a booking cannot slip in between the check and the delete
    const found = await client.query(
      "SELECT id, organizer_id FROM events WHERE id = $1 FOR UPDATE",
      [id],
    );
    const event = found.rows[0];

    if (!event) {
      throw new AppError(404, "Event not found");
    }
    if (event.organizer_id !== userId) {
      throw new AppError(403, "You can only delete your own events");
    }

    const confirmed = await client.query(
      "SELECT 1 FROM bookings WHERE event_id = $1 AND status = 'confirmed' LIMIT 1",
      [id],
    );
    if (confirmed.rowCount) {
      throw new AppError(400, "Cannot delete an event that has confirmed bookings");
    }

    // cancelled bookings are removed by ON DELETE CASCADE
    await client.query("DELETE FROM events WHERE id = $1", [id]);
  });

export const eventService = {
  createEvent,
  getAllEvents,
  getEventById,
  updateEvent,
  deleteEvent,
};
