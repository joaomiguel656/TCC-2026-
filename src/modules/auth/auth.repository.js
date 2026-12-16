import sql from "../../config/database.js";

const COLUNAS_PUBLICAS = 'id, nome, email, criado_em';

async function criar({ nome, email, senhaHash }) {
  const rows = await sql.query(
    `INSERT INTO usuario (nome, email, senha_hash)
     VALUES ($1, $2, $3)
     RETURNING ${COLUNAS_PUBLICAS}`,
    [nome, email, senhaHash]
  );
  return rows[0];
}

// Retorna também o senha_hash: uso exclusivo do login
async function buscarPorEmail(email) {
  const rows = await sql.query(
    `SELECT ${COLUNAS_PUBLICAS}, senha_hash
     FROM usuario
     WHERE email = $1`,
    [email]
  );
  return rows[0] || null;
}

async function buscarPorId(id) {
  const rows = await sql.query(
    `SELECT ${COLUNAS_PUBLICAS} FROM usuario WHERE id = $1`,
    [id]
  );
  return rows[0] || null;
}

export default {
  criar,
  buscarPorEmail,
  buscarPorId
};