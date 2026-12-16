import {
  pgTable,
  uuid,
  varchar,
  timestamp,
  unique,
  foreignKey,
  check,
  pgEnum
} from "drizzle-orm/pg-core";

import { sql } from "drizzle-orm";

import { usuario } from "./usuario.schema.js";
import { escalacao } from "./escalacao.schema.js";
import { time } from "./time.schema.js";

export const campeonatoStatusEnum = pgEnum(
  "campeonato_status",
  ["AGUARDANDO", "EM_ANDAMENTO", "FINALIZADO"]
);

export const campeonato = pgTable("campeonato", {
  id: uuid("id").defaultRandom().primaryKey(),

  nome: varchar("nome", { length: 100 }).notNull().unique(),

  status: campeonatoStatusEnum("status")
    .default("AGUARDANDO")
    .notNull(),

  dataCriacao: timestamp("data_criacao", {
    withTimezone: true
  }).defaultNow().notNull()
});

// Um participante pode ser um usuário com escalação (PvP ou jogador no modo solo)
// OU um time histórico (adversário/bot no modo solo).
export const campeonatoParticipante = pgTable(
  "campeonato_participante",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    campeonatoId: uuid("campeonato_id").notNull(),

    usuarioId: uuid("usuario_id"),

    escalacaoId: uuid("escalacao_id"),

    timeId: uuid("time_id")
  },
  (table) => [
    unique("campeonato_usuario_unique").on(
      table.campeonatoId,
      table.usuarioId
    ),

    unique("campeonato_escalacao_unique").on(
      table.campeonatoId,
      table.escalacaoId
    ),

    unique("campeonato_time_unique").on(
      table.campeonatoId,
      table.timeId
    ),

    foreignKey({
      columns: [table.campeonatoId],
      foreignColumns: [campeonato.id],
      name: "campeonato_participante_campeonato_fk"
    }),

    foreignKey({
      columns: [table.usuarioId],
      foreignColumns: [usuario.id],
      name: "campeonato_participante_usuario_fk"
    }),

    foreignKey({
      columns: [table.escalacaoId],
      foreignColumns: [escalacao.id],
      name: "campeonato_participante_escalacao_fk"
    }),

    foreignKey({
      columns: [table.timeId],
      foreignColumns: [time.id],
      name: "campeonato_participante_time_fk"
    }),

    check(
      "campeonato_participante_tipo_check",
      sql`(${table.usuarioId} IS NOT NULL AND ${table.escalacaoId} IS NOT NULL AND ${table.timeId} IS NULL) OR (${table.usuarioId} IS NULL AND ${table.escalacaoId} IS NULL AND ${table.timeId} IS NOT NULL)`
    )
  ]
);