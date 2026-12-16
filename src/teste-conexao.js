
import { db } from "./config/database.js";
import { sql } from "drizzle-orm";

for (let i = 1; i <= 10; i++) {
  try {
    await db.execute(sql`SELECT NOW()`);
    console.log(`Teste ${i}: OK`);
  } catch (error) {
    console.log(`Teste ${i}: FALHOU`);
    console.log(error.cause);
  }

  await new Promise(resolve => setTimeout(resolve, 2000));
}

process.exit(0);
