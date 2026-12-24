import app from "./app";
import env from "./config/env";
import pool from "./config/db";

const start = async () => {
  try {
    await pool.query("SELECT 1");
    console.log("Connected to PostgreSQL");

    app.listen(env.port, () => {
      console.log(`EventHive server running on port ${env.port}`);
    });
  } catch (err) {
    console.error("Failed to start server:", (err as Error).message);
    process.exit(1);
  }
};

// On Vercel the exported app runs as a serverless function, so only listen locally
if (!process.env.VERCEL) {
  start();
}

export default app;
