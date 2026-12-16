import campeonatoRepository from "./campeonato.repository.js";

import usuarioRepository from "../usuario/usuario.repository.js";
import escalacaoRepository from "../escalacoes/escalacao.repository.js";
import timeRepository from "../time/time.repository.js";
import partidaService from "../partida/partida.service.js";

function embaralhar(lista) {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

function definirTamanhoChave(qtdTimes, tamanhoSolicitado) {
  const permitidos = [8, 4, 2];
  if (tamanhoSolicitado !== undefined) {
    if (!permitidos.includes(tamanhoSolicitado)) {
      throw Object.assign(
        new Error("O tamanho do mata-mata solo deve ser 2, 4 ou 8."),
        { status: 400 }
      );
    }
    if (qtdTimes < tamanhoSolicitado - 1) {
      throw Object.assign(
        new Error(
          `Não há times históricos suficientes para um chaveamento de ${tamanhoSolicitado} times.`
        ),
        { status: 400 }
      );
    }
    return tamanhoSolicitado;
  }

  for (const t of permitidos) {
    if (qtdTimes >= t - 1) return t;
  }
  return 0;
}

class CampeonatoService {

  async getAll() {
    return await campeonatoRepository.findAll();
  }

  async getById(id) {
    const campeonato = await campeonatoRepository.findById(id);

    if (!campeonato) {
      throw Object.assign(
        new Error("Campeonato não encontrado."),
        { status: 404 }
      );
    }

    return campeonato;
  }

  // Busca os participantes de um campeonato
  async getParticipantes(campeonatoId) {
    await this.getById(campeonatoId);

    return await campeonatoRepository.findParticipantes(campeonatoId);
  }

  // Busca o chaveamento do campeonato vinculado a uma escalação
  async getPorEscalacao(escalacaoId, autenticadoId) {
    const escalacao = await escalacaoRepository.findById(escalacaoId);

    if (!escalacao) {
      throw Object.assign(
        new Error("Escalação não encontrada."),
        { status: 404 }
      );
    }

    if (autenticadoId && escalacao.usuarioId !== autenticadoId) {
      throw Object.assign(
        new Error("Você não tem permissão para acessar esta escalação."),
        { status: 403 }
      );
    }

    const camp = await campeonatoRepository.findByEscalacao(escalacaoId);

    if (!camp) {
      throw Object.assign(
        new Error("Nenhum campeonato encontrado para esta escalação."),
        { status: 404 }
      );
    }

    return await partidaService.getChaveamento(camp.id);
  }

  // Cria (ou recupera) um mata-mata solo do usuário contra times históricos (bots)
  async criarSolo(dados, autenticadoId) {
    if (!dados || typeof dados !== "object" || Array.isArray(dados)) {
      throw Object.assign(
        new Error("Dados inválidos para iniciar o mata-mata."),
        { status: 400 }
      );
    }

    const { escalacaoId, nome, tamanho } = dados;

    if (!escalacaoId) {
      throw Object.assign(
        new Error("A escalação é obrigatória para iniciar o mata-mata."),
        { status: 400 }
      );
    }

    const escalacao = await escalacaoRepository.findById(escalacaoId);

    if (!escalacao) {
      throw Object.assign(
        new Error("Escalação não encontrada."),
        { status: 404 }
      );
    }

    if (autenticadoId && escalacao.usuarioId !== autenticadoId) {
      throw Object.assign(
        new Error("Essa escalação não pertence ao usuário autenticado."),
        { status: 403 }
      );
    }

    if (escalacao.status !== "FINALIZADA") {
      throw Object.assign(
        new Error("Finalize a escalação com 11 atletas antes de iniciar o mata-mata."),
        { status: 400 }
      );
    }

    // Se essa escalação já está em um campeonato, devolve o chaveamento existente (idempotente)
    const existente = await campeonatoRepository.findByEscalacao(escalacaoId);
    if (existente) {
      return await partidaService.getChaveamento(existente.id);
    }

    let timesDisponiveis = await timeRepository.findAllWithAtletas();
    if (timesDisponiveis.length < 1) {
      timesDisponiveis = await timeRepository.findAll();
    }

    const size = definirTamanhoChave(timesDisponiveis.length, tamanho);
    if (!size) {
      throw Object.assign(
        new Error("Não há times históricos cadastrados para montar o mata-mata."),
        { status: 404 }
      );
    }

    const usuario = await usuarioRepository.findById(escalacao.usuarioId);
    const nomeBase =
      typeof nome === "string" && nome.trim()
        ? nome.trim()
        : `Mata-mata de ${usuario?.nome || "Jogador"} - ${Date.now()}`;
    const nomeFinal = nomeBase.slice(0, 100);

    const novoCamp = await campeonatoRepository.create({
      nome: nomeFinal,
      status: "AGUARDANDO"
    });

    const rivais = embaralhar(timesDisponiveis).slice(0, size - 1);

    await campeonatoRepository.createParticipantesBatch([
      {
        campeonatoId: novoCamp.id,
        usuarioId: escalacao.usuarioId,
        escalacaoId: escalacao.id,
        timeId: null
      },
      ...rivais.map((t) => ({
        campeonatoId: novoCamp.id,
        usuarioId: null,
        escalacaoId: null,
        timeId: t.id
      }))
    ]);

    return await partidaService.gerarChaveamento(novoCamp.id);
  }

  // Cadastra um campeonato (PvP ou personalizado)
  async create(dados) {
    if (!dados || typeof dados !== "object" || Array.isArray(dados)) {
      throw Object.assign(
        new Error("Dados do campeonato inválidos."),
        { status: 400 }
      );
    }

    const { nome } = dados;

    if (typeof nome !== "string" || !nome.trim()) {
      throw Object.assign(
        new Error("O nome do campeonato é obrigatório."),
        { status: 400 }
      );
    }

    const nomeFormatado = nome.trim();

    if (nomeFormatado.length > 100) {
      throw Object.assign(
        new Error("O nome deve possuir no máximo 100 caracteres."),
        { status: 400 }
      );
    }

    const campeonatoExistente =
      await campeonatoRepository.findByNome(nomeFormatado);

    if (campeonatoExistente) {
      throw Object.assign(
        new Error("Já existe um campeonato com esse nome."),
        { status: 409 }
      );
    }

    // O status inicial será sempre AGUARDANDO
    return await campeonatoRepository.create({
      nome: nomeFormatado,
      status: "AGUARDANDO"
    });
  }

  // Atualiza o nome ou o status do campeonato
  async update(id, dados) {
    if (!dados || typeof dados !== "object" || Array.isArray(dados)) {
      throw Object.assign(
        new Error("Dados de atualização inválidos."),
        { status: 400 }
      );
    }

    const campeonatoAtual = await this.getById(id);

    const dadosAtualizados = {};

    if (dados.nome !== undefined) {
      if (
        typeof dados.nome !== "string" ||
        !dados.nome.trim() ||
        dados.nome.trim().length > 100
      ) {
        throw Object.assign(
          new Error("Informe um nome válido de até 100 caracteres."),
          { status: 400 }
        );
      }

      const nomeFormatado = dados.nome.trim();

      const campeonatoExistente =
        await campeonatoRepository.findByNome(nomeFormatado);

      if (campeonatoExistente && campeonatoExistente.id !== id) {
        throw Object.assign(
          new Error("Já existe outro campeonato com esse nome."),
          { status: 409 }
        );
      }

      dadosAtualizados.nome = nomeFormatado;
    }

    if (dados.status !== undefined) {
      const statusPermitidos = [
        "AGUARDANDO",
        "EM_ANDAMENTO",
        "FINALIZADO"
      ];

      if (!statusPermitidos.includes(dados.status)) {
        throw Object.assign(
          new Error("Status do campeonato inválido."),
          { status: 400 }
        );
      }

      const transicoesPermitidas = {
        AGUARDANDO: ["EM_ANDAMENTO"],
        EM_ANDAMENTO: ["FINALIZADO"],
        FINALIZADO: []
      };

      if (
        dados.status !== campeonatoAtual.status &&
        !transicoesPermitidas[campeonatoAtual.status].includes(dados.status)
      ) {
        throw Object.assign(
          new Error("Essa mudança de status não é permitida."),
          { status: 400 }
        );
      }

      dadosAtualizados.status = dados.status;
    }

    if (Object.keys(dadosAtualizados).length === 0) {
      throw Object.assign(
        new Error("Informe algum dado para atualizar."),
        { status: 400 }
      );
    }

    return await campeonatoRepository.update(id, dadosAtualizados);
  }

  // Inscreve um usuário em um campeonato (PvP)
  async adicionarParticipante(dados, autenticadoId) {
    if (!dados || typeof dados !== "object" || Array.isArray(dados)) {
      throw Object.assign(
        new Error("Dados da inscrição inválidos."),
        { status: 400 }
      );
    }

    const { campeonatoId, escalacaoId } = dados;
    const usuarioId = dados.usuarioId ?? autenticadoId;

    if (!campeonatoId || !usuarioId || !escalacaoId) {
      throw Object.assign(
        new Error("Campeonato, usuário e escalação são obrigatórios."),
        { status: 400 }
      );
    }

    if (autenticadoId && usuarioId !== autenticadoId) {
      throw Object.assign(
        new Error("Não é permitido inscrever outro usuário."),
        { status: 403 }
      );
    }

    const campeonato = await this.getById(campeonatoId);

    if (campeonato.status !== "AGUARDANDO") {
      throw Object.assign(
        new Error("Não é possível participar de um campeonato que já começou."),
        { status: 400 }
      );
    }

    const usuario = await usuarioRepository.findById(usuarioId);

    if (!usuario) {
      throw Object.assign(
        new Error("Usuário não encontrado."),
        { status: 404 }
      );
    }

    const escalacao = await escalacaoRepository.findById(escalacaoId);

    if (!escalacao) {
      throw Object.assign(
        new Error("Escalação não encontrada."),
        { status: 404 }
      );
    }

    if (escalacao.usuarioId !== usuarioId) {
      throw Object.assign(
        new Error("Essa escalação não pertence ao usuário informado."),
        { status: 403 }
      );
    }

    if (escalacao.status !== "FINALIZADA") {
      throw Object.assign(
        new Error("A escalação precisa estar finalizada (11 atletas) para participar do campeonato."),
        { status: 400 }
      );
    }

    const usuarioInscrito =
      await campeonatoRepository.findByCampeonatoEUsuario(
        campeonatoId,
        usuarioId
      );

    if (usuarioInscrito) {
      throw Object.assign(
        new Error("Esse usuário já participa do campeonato."),
        { status: 409 }
      );
    }

    const escalacaoUtilizada =
      await campeonatoRepository.findByCampeonatoEEscalacao(
        campeonatoId,
        escalacaoId
      );

    if (escalacaoUtilizada) {
      throw Object.assign(
        new Error("Essa escalação já está inscrita no campeonato."),
        { status: 409 }
      );
    }

    return await campeonatoRepository.createParticipante({
      campeonatoId,
      usuarioId,
      escalacaoId,
      timeId: null
    });
  }

  // Remove um participante
  async removerParticipante(id, autenticadoId) {
    const participante = await campeonatoRepository.findParticipanteById(id);

    if (!participante) {
      throw Object.assign(
        new Error("Participante não encontrado."),
        { status: 404 }
      );
    }

    if (autenticadoId && participante.usuarioId && participante.usuarioId !== autenticadoId) {
      throw Object.assign(
        new Error("Você só pode remover a sua própria inscrição."),
        { status: 403 }
      );
    }

    const campeonato = await this.getById(participante.campeonatoId);

    if (campeonato.status !== "AGUARDANDO") {
      throw Object.assign(
        new Error("Não é possível remover participantes após o início do campeonato."),
        { status: 400 }
      );
    }

    return await campeonatoRepository.deleteParticipante(id);
  }

  async delete(id) {
    const campeonato = await this.getById(id);

    if (campeonato.status !== "AGUARDANDO") {
      throw Object.assign(
        new Error("Somente campeonatos que ainda não começaram podem ser excluídos."),
        { status: 400 }
      );
    }

    return await campeonatoRepository.delete(id);
  }

}

export default new CampeonatoService();
