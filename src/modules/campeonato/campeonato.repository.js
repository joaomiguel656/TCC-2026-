import { eq, and, desc } from "drizzle-orm";

import { db } from "../../config/database.js";

import {
  campeonato,
  campeonatoParticipante
} from "../../db/schema/campeonato.schema.js";

import { usuario } from "../../db/schema/usuario.schema.js";
import { escalacao } from "../../db/schema/escalacao.schema.js";
import { time } from "../../db/schema/time.schema.js";
import { partida } from "../../db/schema/partida.schema.js";

class CampeonatoRepository {

  // Lista todos os campeonatos
  async findAll() {
    return await db
      .select()
      .from(campeonato)
      .orderBy(desc(campeonato.dataCriacao));
  }

  // Busca campeonato pelo ID
  async findById(id) {
    const result = await db
      .select()
      .from(campeonato)
      .where(eq(campeonato.id, id));

    return result[0] || null;
  }

  // Busca campeonato pelo nome
  async findByNome(nome) {
    const result = await db
      .select()
      .from(campeonato)
      .where(eq(campeonato.nome, nome));

    return result[0] || null;
  }

  // Busca o campeonato mais recente vinculado a uma escalação
  async findByEscalacao(escalacaoId) {
    const result = await db
      .select({
        campeonato
      })
      .from(campeonatoParticipante)
      .innerJoin(
        campeonato,
        eq(campeonatoParticipante.campeonatoId, campeonato.id)
      )
      .where(eq(campeonatoParticipante.escalacaoId, escalacaoId))
      .orderBy(desc(campeonato.dataCriacao))
      .limit(1);

    return result[0]?.campeonato || null;
  }

  // Lista os participantes de um campeonato (jogadores PvP e times históricos bots)
  async findParticipantes(campeonatoId) {
    const rows = await db
      .select({
        participante: campeonatoParticipante,
        usuario: {
          id: usuario.id,
          nome: usuario.nome,
          email: usuario.email
        },
        escalacao: {
          id: escalacao.id,
          nome: escalacao.nome,
          status: escalacao.status
        },
        time: {
          id: time.id,
          nome: time.nome,
          ano: time.ano
        }
      })
      .from(campeonatoParticipante)
      .leftJoin(
        usuario,
        eq(campeonatoParticipante.usuarioId, usuario.id)
      )
      .leftJoin(
        escalacao,
        eq(campeonatoParticipante.escalacaoId, escalacao.id)
      )
      .leftJoin(
        time,
        eq(campeonatoParticipante.timeId, time.id)
      )
      .where(eq(campeonatoParticipante.campeonatoId, campeonatoId));

    return rows.map((row) => ({
      participante: row.participante,
      usuario: row.usuario?.id ? row.usuario : null,
      escalacao: row.escalacao?.id ? row.escalacao : null,
      time: row.time?.id ? row.time : null
    }));
  }

  // Busca inscrição pelo campeonato e usuário
  async findByCampeonatoEUsuario(campeonatoId, usuarioId) {
    const result = await db
      .select()
      .from(campeonatoParticipante)
      .where(
        and(
          eq(campeonatoParticipante.campeonatoId, campeonatoId),
          eq(campeonatoParticipante.usuarioId, usuarioId)
        )
      );

    return result[0] || null;
  }

  // Busca inscrição pelo campeonato e escalação
  async findByCampeonatoEEscalacao(campeonatoId, escalacaoId) {
    const result = await db
      .select()
      .from(campeonatoParticipante)
      .where(
        and(
          eq(campeonatoParticipante.campeonatoId, campeonatoId),
          eq(campeonatoParticipante.escalacaoId, escalacaoId)
        )
      );

    return result[0] || null;
  }

  // Busca inscrição pelo campeonato e time histórico (bot)
  async findByCampeonatoETime(campeonatoId, timeId) {
    const result = await db
      .select()
      .from(campeonatoParticipante)
      .where(
        and(
          eq(campeonatoParticipante.campeonatoId, campeonatoId),
          eq(campeonatoParticipante.timeId, timeId)
        )
      );

    return result[0] || null;
  }

  // Cadastra um campeonato
  async create(dados) {
    const result = await db
      .insert(campeonato)
      .values(dados)
      .returning();

    return result[0];
  }

  // Atualiza um campeonato
  async update(id, dados) {
    const result = await db
      .update(campeonato)
      .set(dados)
      .where(eq(campeonato.id, id))
      .returning();

    return result[0] || null;
  }

  // Inscreve um participante
  async createParticipante(dados) {
    const result = await db
      .insert(campeonatoParticipante)
      .values(dados)
      .returning();

    return result[0];
  }

  // Inscreve múltiplos participantes de uma vez
  async createParticipantesBatch(lista) {
    if (!lista.length) return [];
    return await db
      .insert(campeonatoParticipante)
      .values(lista)
      .returning();
  }

  // Remove um participante
  async deleteParticipante(id) {
    const result = await db
      .delete(campeonatoParticipante)
      .where(eq(campeonatoParticipante.id, id))
      .returning();

    return result[0] || null;
  }

  // Exclui o campeonato, suas partidas e inscrições de forma atômica (compatível com neon-http)
  async delete(id) {
    await db.batch([
      db.delete(partida).where(eq(partida.campeonatoId, id)),
      db
        .delete(campeonatoParticipante)
        .where(eq(campeonatoParticipante.campeonatoId, id)),
      db.delete(campeonato).where(eq(campeonato.id, id))
    ]);

    return { id };
  }

  async findParticipanteById(id) {
    const result = await db
      .select()
      .from(campeonatoParticipante)
      .where(eq(campeonatoParticipante.id, id));

    return result[0] || null;
  }

}

export default new CampeonatoRepository();
