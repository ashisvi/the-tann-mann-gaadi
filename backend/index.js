const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const { Pool } = require("pg");

// Load environment variables from .env if present
dotenv.config();

const app = express();
const PORT = process.env.PORT || 4000;

// Middleware
app.use(cors());
app.use(express.json());

// PostgreSQL pool configuration
// Prefer DATABASE_URL if provided, otherwise use individual vars
const pool = process.env.DATABASE_URL
  ? new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl:
        process.env.PGSSLMODE === "require"
          ? { rejectUnauthorized: false }
          : false,
    })
  : new Pool({
      host: process.env.PGHOST || "localhost",
      port: Number(process.env.PGPORT) || 5432,
      user: process.env.PGUSER || "postgres",
      password: process.env.PGPASSWORD || "",
      database: process.env.PGDATABASE || "the_tann_mann_gaadi",
    });

// Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

// POST endpoint to receive form submissions and store in PostgreSQL
app.post("/api/submit", async (req, res) => {
  const { name, phone, email } = req.body || {};

  if (!name || !phone || !email) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  try {
    const query = `
      INSERT INTO submissions (name, phone, email)
      VALUES ($1, $2, $3)
      RETURNING id, name, phone, email, created_at;
    `;

    const values = [name, phone, email];
    const result = await pool.query(query, values);

    return res.status(201).json({
      message: "Submission saved",
      submission: result.rows[0],
    });
  } catch (err) {
    console.error("Error inserting submission:", err);
    return res.status(500).json({ error: "Failed to save submission" });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`Backend listening on http://localhost:${PORT}`);
});
