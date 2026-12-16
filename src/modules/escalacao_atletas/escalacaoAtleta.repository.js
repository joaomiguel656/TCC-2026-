import { eq, and } from "drizzle-orm";

import { db } from "../../config/database.js";
import { escalacaoAtleta } from "../../db/schema/escalacao-atleta.schema.js";
import { atleta } from "../../db/schema/atleta.schema.js";
import { time } from "../../db/schema/time.schema.js";
import { posicao } from "../../db/schema/posicao.schema.js";

class EscalacaoAtletaRepository {

  async findAll() {
    return await db
      .select()
      .from(escalacaoAtleta);
  }

  async findById(id) {
    const result = await db
      .select()
      .from(escalacaoAtleta)
      .where(eq(escalacaoAtleta.id, id));

    return result[0] || null;
  }

  async findByEscalacao(escalacaoId) {
    const rows = await db
      .select({
        registro: escalacaoAtleta,
        atleta: {
          id: atleta.id,
          nome: atleta.nome,
          nota: atleta.nota,
          timeId: atleta.timeId
        },
        time: {
          id: time.id,
          nome: time.nome,
          ano: time.ano
        },
        posicao: {
          id: posicao.id,
          nome: posicao.nome
        }
      })
      .from(escalacaoAtleta)
      .leftJoin(atleta, eq(escalacaoAtleta.atletaId, atleta.id))
      .leftJoin(time, eq(atleta.timeId, time.id))
      .leftJoin(posicao, eq(escalacaoAtleta.posicaoId, posicao.id))
      .where(eq(escalacaoAtleta.escalacaoId, escalacaoId));

    return rows.map((row) => ({
      ...row.registro,
      atleta: row.atleta?.id ? row.atleta : null,
      time: row.time?.id ? row.time : null,
      posicao: row.posicao?.id ? row.posicao : null
    }));
  }

  async findByGiro(giroId) {
    const result = await db
      .select()
      .from(escalacaoAtleta)
      .where(eq(escalacaoAtleta.giroId, giroId));

    return result[0] || null;
  }

  async findByEscalacaoEPosicao(escalacaoId, posicaoId) {
    return await db
      .select()
      .from(escalacaoAtleta)
      .where(
        and(
          eq(escalacaoAtleta.escalacaoId, escalacaoId),
          eq(escalacaoAtleta.posicaoId, posicaoId)
        )
      );
  }

  async create(dados) {
    const result = await db
      .insert(escalacaoAtleta)
      .values(dados)
      .returning();

    return result[0];
  }

}

export default new EscalacaoAtletaRepository();
