import "dotenv/config";
import pg from "pg";

const { Pool } = pg;

const pool = new Pool(
  process.env.DATABASE_URL
    ? { connectionString: process.env.DATABASE_URL

     }
    : {
        host: process.env.DB_HOST,
        port: Number(process.env.DB_PORT || 5432),
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME
      }
);

pool.on("error", (error) => {
  console.error("Unexpected PostgreSQL error:", error.message);
});

pool.connect((err, client, release) => {
  if (err) {
    return console.error('Database connection error:', err.message);
  }

  console.log('PostgreSQL connected successfully!');
  release();
});
export default pool;
