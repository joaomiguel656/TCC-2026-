import escalacaoRepository from "./escalacao.repository.js";

import usuarioRepository from "../usuario/usuario.repository.js";
import formacaoRepository from "../formacoes/formacao.repository.js";
import giroRepository from "../giro/giro.repository.js";
import timeRepository from "../time/time.repository.js";
import atletaRepository from "../atleta/atleta.repository.js";
import escalacaoAtletaRepository from "../escalacao_atletas/escalacaoAtleta.repository.js";

const MAX_REGIROS = 5;

class EscalacaoService {

  verificarDono(escalacao, autenticadoId) {
    if (autenticadoId && escalacao.usuarioId !== autenticadoId) {
      throw Object.assign(
        new Error("Você não tem permissão para acessar esta escalação."),
        { status: 403 }
      );
    }
  }

  // Busca todas as escalações
  async getAll() {
    return await escalacaoRepository.findAll();
  }

  // Busca uma escalação pelo ID
  async getById(id, autenticadoId) {
    const escalacao = await escalacaoRepository.findById(id);

    if (!escalacao) {
      throw Object.assign(
        new Error("Escalação não encontrada."),
        { status: 404 }
      );
    }

    this.verificarDono(escalacao, autenticadoId);

    return escalacao;
  }

  // Busca estado completo da escalação para reconstruir o jogo a partir do banco
  async getDetalhes(id, autenticadoId) {
    const escalacao = await this.getById(id, autenticadoId);

    const [formacao, atletasEscalados, giros] = await Promise.all([
      formacaoRepository.findById(escalacao.formacaoId),
      escalacaoAtletaRepository.findByEscalacao(id),
      giroRepository.findByEscalacao(id)
    ]);

    const girosUsados = new Set(atletasEscalados.map((item) => item.giroId));
    const girosSubstituidos = new Set(
      giros.filter((g) => g.giroAnteriorId).map((g) => g.giroAnteriorId)
    );

    const giroPendente =
      giros
        .slice()
        .sort((a, b) => b.numero - a.numero)
        .find((g) => !girosUsados.has(g.id) && !girosSubstituidos.has(g.id)) ||
      null;

    let giroAberto = null;
    if (giroPendente) {
      const [timeSorteado, atletasDoTime] = await Promise.all([
        timeRepository.findById(giroPendente.timeId),
        atletaRepository.findByTime(giroPendente.timeId)
      ]);
      giroAberto = {
        ...giroPendente,
        time: timeSorteado,
        atletas: atletasDoTime
      };
    }

    const regirosUsados = giros.filter((g) => g.eRegiro).length;

    return {
      ...escalacao,
      formacao,
      atletas: atletasEscalados,
      giros,
      giroAberto,
      regirosUsados,
      regirosRestantes: Math.max(0, MAX_REGIROS - regirosUsados)
    };
  }

  // Busca as escalações de um usuário
  async getByUsuario(usuarioId) {
    const usuario = await usuarioRepository.findById(usuarioId);

    if (!usuario) {
      throw Object.assign(
        new Error("Usuário não encontrado."),
        { status: 404 }
      );
    }

    return await escalacaoRepository.findByUsuario(usuarioId);
  }

  // Cria uma nova escalação
  async create(dados) {
    if (!dados || typeof dados !== "object" || Array.isArray(dados)) {
      throw Object.assign(
        new Error("Dados da escalação inválidos."),
        { status: 400 }
      );
    }

    const { usuarioId, formacaoId, nome } = dados;

    if (!usuarioId || !formacaoId) {
      throw Object.assign(
        new Error("Usuário e formação são obrigatórios."),
        { status: 400 }
      );
    }

    if (nome !== undefined && nome !== null) {
      if (
        typeof nome !== "string" ||
        !nome.trim() ||
        nome.trim().length > 100
      ) {
        throw Object.assign(
          new Error("O nome deve possuir entre 1 e 100 caracteres."),
          { status: 400 }
        );
      }
    }

    const usuario = await usuarioRepository.findById(usuarioId);

    if (!usuario) {
      throw Object.assign(
        new Error("Usuário não encontrado."),
        { status: 404 }
      );
    }

    const formacao = await formacaoRepository.findById(formacaoId);

    if (!formacao) {
      throw Object.assign(
        new Error("Formação não encontrada."),
        { status: 404 }
      );
    }

    return await escalacaoRepository.create({
      usuarioId,
      formacaoId,
      nome: nome?.trim() || null
    });
  }

  // Atualiza o nome de uma escalação
  async update(id, dados, autenticadoId) {
    const escalacao = await this.getById(id, autenticadoId);

    if (escalacao.status === "FINALIZADA") {
      throw Object.assign(
        new Error("Não é possível alterar uma escalação finalizada."),
        { status: 409 }
      );
    }

    if (!dados || typeof dados !== "object" || Array.isArray(dados)) {
      throw Object.assign(
        new Error("Dados de atualização inválidos."),
        { status: 400 }
      );
    }

    const camposPermitidos = ["nome"];
    const camposInvalidos = Object.keys(dados).some(
      (campo) => !camposPermitidos.includes(campo)
    );

    if (camposInvalidos) {
      throw Object.assign(
        new Error("Não é permitido atualizar esses campos."),
        { status: 400 }
      );
    }

    const dadosAtualizados = {};

    if (dados.nome !== undefined) {
      if (dados.nome === null) {
        dadosAtualizados.nome = null;
      } else if (
        typeof dados.nome === "string" &&
        dados.nome.trim() &&
        dados.nome.trim().length <= 100
      ) {
        dadosAtualizados.nome = dados.nome.trim();
      } else {
        throw Object.assign(
          new Error("O nome informado é inválido."),
          { status: 400 }
        );
      }
    }

    if (Object.keys(dadosAtualizados).length === 0) {
      throw Object.assign(
        new Error("Informe algum campo para atualizar."),
        { status: 400 }
      );
    }

    return await escalacaoRepository.update(id, dadosAtualizados);
  }

  // Finaliza uma escalação
  async finalizar(id, autenticadoId) {
    const escalacao = await this.getById(id, autenticadoId);

    if (escalacao.status === "FINALIZADA") {
      throw Object.assign(
        new Error("Esta escalação já foi finalizada."),
        { status: 409 }
      );
    }

    const jogadores = await escalacaoAtletaRepository.findByEscalacao(id);

    // A escalação precisa possuir exatamente 11 jogadores
    if (jogadores.length !== 11) {
      throw Object.assign(
        new Error("A escalação precisa possuir exatamente 11 jogadores para ser finalizada."),
        { status: 400 }
      );
    }

    return await escalacaoRepository.update(id, {
      status: "FINALIZADA"
    });
  }

  // Exclui uma escalação
  async delete(id, autenticadoId) {
    const escalacao = await this.getById(id, autenticadoId);

    if (escalacao.status === "FINALIZADA") {
      throw Object.assign(
        new Error("Não é possível excluir uma escalação finalizada."),
        { status: 409 }
      );
    }

    const giros = await giroRepository.findByEscalacao(id);

    if (giros.length > 0) {
      throw Object.assign(
        new Error("Não é possível excluir uma escalação que possui giros registrados."),
        { status: 409 }
      );
    }

    const jogadores = await escalacaoAtletaRepository.findByEscalacao(id);

    if (jogadores.length > 0) {
      throw Object.assign(
        new Error("Não é possível excluir uma escalação que possui jogadores registrados."),
        { status: 409 }
      );
    }

    return await escalacaoRepository.delete(id);
  }

}

export default new EscalacaoService();
