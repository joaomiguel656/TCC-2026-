import { neon } from "@neondatabase/serverless";

const sql = neon(process.env.DATABASE_URL);
console.log(await sql`select count(*) from "time"`);