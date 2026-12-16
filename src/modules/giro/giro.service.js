import giroRepository from "./giro.repository.js";

import escalacaoRepository from "../escalacoes/escalacao.repository.js";
import timeRepository from "../time/time.repository.js";
import escalacaoAtletaRepository from "../escalacao_atletas/escalacaoAtleta.repository.js";

class GiroService {

  verificarDono(escalacao, autenticadoId) {
    if (autenticadoId && escalacao.usuarioId !== autenticadoId) {
      throw Object.assign(
        new Error("Você não tem permissão para acessar esta escalação."),
        { status: 403 }
      );
    }
  }

  async getAll() {
    return await giroRepository.findAll();
  }

  async getById(id, autenticadoId) {
    const giro = await giroRepository.findById(id);

    if (!giro) {
      throw Object.assign(new Error("Giro não encontrado."), { status: 404 });
    }

    if (autenticadoId) {
      const escalacao = await escalacaoRepository.findById(giro.escalacaoId);
      if (escalacao) this.verificarDono(escalacao, autenticadoId);
    }

    return giro;
  }

  async getByEscalacao(escalacaoId, autenticadoId) {
    const escalacao = await escalacaoRepository.findById(escalacaoId);

    if (!escalacao) {
      throw Object.assign(new Error("Escalação não encontrada."), { status: 404 });
    }

    this.verificarDono(escalacao, autenticadoId);

    return await giroRepository.findByEscalacao(escalacaoId);
  }

  async create(dados, autenticadoId) {
    if (!dados || typeof dados !== "object" || Array.isArray(dados)) {
      throw Object.assign(new Error("Dados do giro inválidos."), { status: 400 });
    }

    // O cliente informa apenas a escalação e se é re-giro.
    // timeId e numero são definidos aqui, no backend.
    const { escalacaoId, eRegiro, giroAnteriorId } = dados;

    if (!escalacaoId) {
      throw Object.assign(new Error("Escalação é obrigatória."), { status: 400 });
    }

    if (eRegiro !== undefined && typeof eRegiro !== "boolean") {
      throw Object.assign(
        new Error("O campo eRegiro deve ser verdadeiro ou falso."),
        { status: 400 }
      );
    }

    const escalacaoExistente = await escalacaoRepository.findById(escalacaoId);

    if (!escalacaoExistente) {
      throw Object.assign(new Error("Escalação não encontrada."), { status: 404 });
    }

    this.verificarDono(escalacaoExistente, autenticadoId);

    if (escalacaoExistente.status !== "EM_ANDAMENTO") {
      throw Object.assign(
        new Error("Não é possível realizar giros em uma escalação finalizada."),
        { status: 400 }
      );
    }

    const [atletasEscalados, girosExistentes] = await Promise.all([
      escalacaoAtletaRepository.findByEscalacao(escalacaoId),
      giroRepository.findByEscalacao(escalacaoId)
    ]);

    if (atletasEscalados.length >= 11) {
      throw Object.assign(
        new Error("A escalação já possui os 11 atletas."),
        { status: 409 }
      );
    }

    const seraRegiro = eRegiro ?? false;

    if (!seraRegiro && giroAnteriorId) {
      throw Object.assign(
        new Error("Um giro normal não pode possuir um giro anterior."),
        { status: 400 }
      );
    }

    if (seraRegiro && !giroAnteriorId) {
      throw Object.assign(
        new Error("É obrigatório informar o giro anterior para realizar um re-giro."),
        { status: 400 }
      );
    }

    // Impede burlar o limite de 5 re-giros (RN03) criando múltiplos giros normais sem escolher atleta
    if (!seraRegiro) {
      const girosUsados = new Set(atletasEscalados.map((item) => item.giroId));
      const girosSubstituidos = new Set(
        girosExistentes
          .filter((g) => g.giroAnteriorId)
          .map((g) => g.giroAnteriorId)
      );

      const giroPendente = girosExistentes.find(
        (g) => !girosUsados.has(g.id) && !girosSubstituidos.has(g.id)
      );

      if (giroPendente) {
        throw Object.assign(
          new Error(
            "Já existe um giro pendente nesta escalação. Escolha um atleta ou utilize um re-giro."
          ),
          { status: 409 }
        );
      }
    }

    let timeAnteriorId = null;

    if (seraRegiro) {
      const quantidadeRegiros = await giroRepository.countRegiros(escalacaoId);

      if (quantidadeRegiros >= 5) {
        throw Object.assign(
          new Error("Limite de cinco re-giros atingido."),
          { status: 400 }
        );
      }

      const giroAnterior = await giroRepository.findById(giroAnteriorId);

      if (!giroAnterior) {
        throw Object.assign(new Error("Giro anterior não encontrado."), { status: 404 });
      }

      if (giroAnterior.escalacaoId !== escalacaoId) {
        throw Object.assign(
          new Error("O giro anterior pertence a outra escalação."),
          { status: 400 }
        );
      }

      const giroAnteriorUtilizado =
        await escalacaoAtletaRepository.findByGiro(giroAnteriorId);

      if (giroAnteriorUtilizado) {
        throw Object.assign(
          new Error("Esse giro já foi utilizado para preencher uma posição e não pode ser substituído."),
          { status: 409 }
        );
      }

      const giroJaSubstituido = await giroRepository.findByGiroAnterior(giroAnteriorId);

      if (giroJaSubstituido) {
        throw Object.assign(
          new Error("Esse giro já foi substituído por outro re-giro."),
          { status: 409 }
        );
      }

      timeAnteriorId = giroAnterior.timeId;
    }

    // Evita repetir times já sorteados nesta escalação (e especialmente o time anterior em re-giro)
    const timesSorteados = Array.from(
      new Set([
        ...girosExistentes.map((g) => g.timeId),
        ...(timeAnteriorId ? [timeAnteriorId] : [])
      ])
    );

    const timeSorteado = await timeRepository.findRandom({
      excludeIds: timesSorteados
    });

    if (!timeSorteado) {
      throw Object.assign(
        new Error("Nenhum time cadastrado para sortear."),
        { status: 404 }
      );
    }

    const numero = (await giroRepository.findMaxNumero(escalacaoId)) + 1;

    const giro = await giroRepository.create({
      escalacaoId,
      timeId: timeSorteado.id,
      numero,
      eRegiro: seraRegiro,
      giroAnteriorId: seraRegiro ? giroAnteriorId : null
    });

    // Devolve o time junto, para o front mostrar o resultado da roleta
    return { ...giro, time: timeSorteado };
  }

}

export default new GiroService();