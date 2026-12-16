import { eq, and, asc } from "drizzle-orm";

import { db } from "../../config/database.js";
import { partida } from "../../db/schema/partida.schema.js";

class PartidaRepository {

  async findAll() {
    return await db
      .select()
      .from(partida)
      .orderBy(asc(partida.rodada), asc(partida.criadaEm));
  }

  async findById(id) {
    const result = await db
      .select()
      .from(partida)
      .where(eq(partida.id, id));

    return result[0] || null;
  }

  async findByCampeonato(campeonatoId) {
    return await db
      .select()
      .from(partida)
      .where(eq(partida.campeonatoId, campeonatoId))
      .orderBy(asc(partida.rodada), asc(partida.criadaEm), asc(partida.id));
  }

  async findByCampeonatoERodada(campeonatoId, rodada) {
    return await db
      .select()
      .from(partida)
      .where(
        and(
          eq(partida.campeonatoId, campeonatoId),
          eq(partida.rodada, rodada)
        )
      )
      .orderBy(asc(partida.criadaEm), asc(partida.id));
  }

  async createBatch(lista) {
    if (!lista.length) return [];
    return await db
      .insert(partida)
      .values(lista)
      .returning();
  }

  async update(id, dados) {
    const result = await db
      .update(partida)
      .set(dados)
      .where(eq(partida.id, id))
      .returning();

    return result[0] || null;
  }

  async deleteByCampeonato(campeonatoId) {
    return await db
      .delete(partida)
      .where(eq(partida.campeonatoId, campeonatoId))
      .returning();
  }

}

export default new PartidaRepository();
