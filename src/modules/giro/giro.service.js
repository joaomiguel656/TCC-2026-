import giroRepository from "./giro.repository.js";

import escalacaoRepository from "../escalacoes/escalacao.repository.js";
import timeRepository from "../time/time.repository.js";
import escalacaoAtletaRepository from "../escalacao_atletas/escalacaoAtleta.repository.js";

class GiroService {

  async getAll() {
    return await giroRepository.findAll();
  }

  async getById(id) {
    const giro = await giroRepository.findById(id);

    if (!giro) {
      throw Object.assign(
        new Error("Giro não encontrado."),
        { status: 404 }
      );
    }

    return giro;
  }

  async getByEscalacao(escalacaoId) {
    const escalacao = await escalacaoRepository.findById(escalacaoId);

    if (!escalacao) {
      throw Object.assign(
        new Error("Escalação não encontrada."),
        { status: 404 }
      );
    }

    return await giroRepository.findByEscalacao(escalacaoId);
  }

  async create(dados) {

    if (!dados || typeof dados !== "object" || Array.isArray(dados)) {
      throw Object.assign(new Error("Dados do giro inválidos."), { status: 400 });
    }

    // O cliente informa apenas a escalação e se é re-giro.
    // timeId e numero são definidos aqui, no backend.
    const { escalacaoId, posicaoId, giroId, atletaId } = dados;

    if (!escalacaoId || !posicaoId || !giroId || !atletaId) {
      throw Object.assign(
        new Error("Escalação, posição, giro e atleta são obrigatórios."),
        { status: 400 }
      );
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

    if (escalacaoExistente.status !== "EM_ANDAMENTO") {
      throw Object.assign(
        new Error("Não é possível realizar giros em uma escalação finalizada."),
        { status: 400 }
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

    if (seraRegiro) {
      const quantidadeRegiros = await giroRepository.countRegiros(escalacaoId);

      if (quantidadeRegiros >= 5) {
        throw Object.assign(new Error("Limite de cinco re-giros atingido."), { status: 400 });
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
    }

    // Sorteio do time (backend) e próximo número do giro
    const timeSorteado = await timeRepository.findRandom();

    if (!timeSorteado) {
      throw Object.assign(new Error("Nenhum time cadastrado para sortear."), { status: 404 });
    }

    const numero = (await giroRepository.findMaxNumero(escalacaoId)) + 1;

    const giro = await giroRepository.create({
      escalacaoId,
      timeId: timeSorteado.id,
      numero,
      eRegiro: seraRegiro,
      giroAnteriorId: seraRegiro ? giroAnteriorId : null
    });
    const atletaEncontrado = await atletaRepository.findById(atletaId);

    if (!atletaEncontrado) {
      throw Object.assign(
        new Error("Atleta não encontrado."),
        { status: 404 }
      );
    }

    if (atletaEncontrado.timeId !== giro.timeId) {
      throw Object.assign(
        new Error("Esse atleta não pertence ao time sorteado."),
        { status: 400 }
      );
    }

    // Devolve o time junto, para o front mostrar o resultado da roleta
    return await escalacaoAtletaRepository.create({
      escalacaoId,
      posicaoId,
      giroId,
      atletaId,
      numeroVaga
    });
  }

}

export default new GiroService();