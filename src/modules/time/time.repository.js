import { eq, and, notInArray, exists, sql } from "drizzle-orm";
import { db } from "../../config/database.js";
import { time } from "../../db/schema/time.schema.js";
import { atleta } from "../../db/schema/atleta.schema.js";

class TimeRepository {

  // Sorteia um time aleatório que possua atletas cadastrados, evitando times na lista de exclusão quando possível
  async findRandom({ excludeIds = [] } = {}) {
    const temAtleta = exists(
      db
        .select({ id: atleta.id })
        .from(atleta)
        .where(eq(atleta.timeId, time.id))
    );

    const condicoes = [temAtleta];
    if (excludeIds.length > 0) {
      condicoes.push(notInArray(time.id, excludeIds));
    }

    const filtrado = await db
      .select()
      .from(time)
      .where(and(...condicoes))
      .orderBy(sql`random()`)
      .limit(1);

    if (filtrado[0]) return filtrado[0];

    // Fallback: se todos os times com atletas já foram excluídos, sorteia qualquer time que tenha atletas
    if (excludeIds.length > 0) {
      const qualquerComAtleta = await db
        .select()
        .from(time)
        .where(temAtleta)
        .orderBy(sql`random()`)
        .limit(1);

      if (qualquerComAtleta[0]) return qualquerComAtleta[0];
    }

    // Último fallback: qualquer time cadastrado
    const result = await db
      .select()
      .from(time)
      .orderBy(sql`random()`)
      .limit(1);

    return result[0] || null;
  }

  async findAllWithAtletas() {
    const temAtleta = exists(
      db
        .select({ id: atleta.id })
        .from(atleta)
        .where(eq(atleta.timeId, time.id))
    );

    return await db
      .select()
      .from(time)
      .where(temAtleta);
  }

  async findAll() {
    return await db.select().from(time);
  }

  async findById(id) {
    const result = await db
      .select()
      .from(time)
      .where(eq(time.id, id));

    return result[0] || null;
  }

  async findByNomeAno(nome, ano) {
    const result = await db
      .select()
      .from(time)
      .where(
        and(
          eq(time.nome, nome),
          eq(time.ano, ano)
        )
      );

    return result[0] || null;
  }

  async create(dados) {
    const result = await db
      .insert(time)
      .values(dados)
      .returning();

    return result[0];
  }

  async update(id, dados) {
    const result = await db
      .update(time)
      .set(dados)
      .where(eq(time.id, id))
      .returning();

    return result[0] || null;
  }

  async delete(id) {
    const result = await db
      .delete(time)
      .where(eq(time.id, id))
      .returning();

    return result[0] || null;
  }

}

export default new TimeRepository();
