import "dotenv/config";

import pg from "pg";
import { drizzle } from "drizzle-orm/node-postgres";

import * as schema from "../db/schema/index.js";

const { Pool } = pg;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

export const db = drizzle({ client: pool, schema });

export default pool;