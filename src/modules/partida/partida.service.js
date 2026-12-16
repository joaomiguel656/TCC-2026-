import partidaRepository from "./partida.repository.js";
import campeonatoRepository from "../campeonato/campeonato.repository.js";
import escalacaoAtletaRepository from "../escalacao_atletas/escalacaoAtleta.repository.js";
import atletaRepository from "../atleta/atleta.repository.js";

const MAX_JOGADORES_FORCA = 11;

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function embaralhar(lista) {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = randInt(0, i);
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

function isPotenciaDeDois(n) {
  return Number.isInteger(n) && n >= 2 && (n & (n - 1)) === 0;
}

export function calcularForcaPorNotas(notas) {
  const validas = notas
    .map(Number)
    .filter((n) => Number.isFinite(n) && n > 0)
    .sort((a, b) => b - a)
    .slice(0, MAX_JOGADORES_FORCA);

  if (!validas.length) return 60;

  const soma = validas.reduce((acc, n) => acc + n, 0);
  return Math.round((soma / validas.length) * 10) / 10;
}

export function simularConfronto(participanteA, participanteB) {
  let vencedor;
  let penaltis = false;

  if (participanteA.forca > participanteB.forca) {
    vencedor = participanteA;
  } else if (participanteB.forca > participanteA.forca) {
    vencedor = participanteB;
  } else {
    // Empate de força: decidido nos pênaltis
    vencedor = Math.random() < 0.5 ? participanteA : participanteB;
    penaltis = true;
  }

  const diff = Math.abs(participanteA.forca - participanteB.forca);
  let golsVencedor;
  let golsPerdedor;

  if (penaltis) {
    golsVencedor = golsPerdedor = randInt(0, 2);
  } else {
    golsVencedor = Math.min(6, 1 + Math.round(diff / 4) + randInt(0, 1));
    golsPerdedor = randInt(0, Math.max(0, golsVencedor - 1));
  }

  return {
    placarA: vencedor.id === participanteA.id ? golsVencedor : golsPerdedor,
    placarB: vencedor.id === participanteB.id ? golsVencedor : golsPerdedor,
    vencedorId: vencedor.id,
    penaltis
  };
}

class PartidaService {

  async getAll() {
    return await partidaRepository.findAll();
  }

  async getById(id) {
    const registro = await partidaRepository.findById(id);

    if (!registro) {
      throw Object.assign(new Error("Partida não encontrada."), { status: 404 });
    }

    return registro;
  }

  async montarParticipantesComForca(campeonatoId) {
    const linhas = await campeonatoRepository.findParticipantes(campeonatoId);

    return await Promise.all(
      linhas.map(async ({ participante, usuario, escalacao, time }) => {
        const isBot = Boolean(participante.timeId);
        let notas = [];

        if (isBot) {
          const atletas = await atletaRepository.findByTime(participante.timeId);
          notas = atletas.map((a) => a.nota);
        } else if (participante.escalacaoId) {
          const registros = await escalacaoAtletaRepository.findByEscalacao(
            participante.escalacaoId
          );
          notas = registros.map((r) => r.atleta?.nota).filter((n) => n !== undefined);
        }

        return {
          id: participante.id,
          campeonatoId: participante.campeonatoId,
          isBot,
          usuarioId: participante.usuarioId,
          escalacaoId: participante.escalacaoId,
          timeId: participante.timeId,
          nome: isBot
            ? time?.nome || "Time histórico"
            : escalacao?.nome || "Minha escalação",
          sub: isBot
            ? time?.ano
              ? String(time.ano)
              : "Time histórico"
            : usuario?.nome || "Jogador",
          forca: calcularForcaPorNotas(notas)
        };
      })
    );
  }

  async getChaveamento(campeonatoId) {
    const camp = await campeonatoRepository.findById(campeonatoId);

    if (!camp) {
      throw Object.assign(new Error("Campeonato não encontrado."), { status: 404 });
    }

    const [participantes, partidas] = await Promise.all([
      this.montarParticipantesComForca(campeonatoId),
      partidaRepository.findByCampeonato(campeonatoId)
    ]);

    const totalRodadas = isPotenciaDeDois(participantes.length)
      ? Math.log2(participantes.length)
      : Math.max(0, ...partidas.map((p) => p.rodada));

    const rodadasMap = new Map();
    for (const p of partidas) {
      if (!rodadasMap.has(p.rodada)) rodadasMap.set(p.rodada, []);
      rodadasMap.get(p.rodada).push({
        ...p,
        penaltis:
          p.status === "FINALIZADA" &&
          p.placarA !== null &&
          p.placarA === p.placarB
      });
    }

    const rodadas = Array.from(rodadasMap.entries())
      .sort(([a], [b]) => a - b)
      .map(([, lista]) => lista);

    let campeao = null;
    if (camp.status === "FINALIZADO" && rodadas.length > 0) {
      const finalRound = rodadas[rodadas.length - 1];
      const partidaFinal = finalRound[0];
      if (partidaFinal?.vencedorId) {
        campeao =
          participantes.find((p) => p.id === partidaFinal.vencedorId) || null;
      }
    }

    return {
      campeonato: camp,
      participantes,
      partidas,
      rodadas,
      totalRodadas,
      campeao
    };
  }

  // Gera a 1ª rodada do mata-mata (suporta PvP e Solo) e inicia o campeonato
  async gerarChaveamento(campeonatoId) {
    const camp = await campeonatoRepository.findById(campeonatoId);

    if (!camp) {
      throw Object.assign(new Error("Campeonato não encontrado."), { status: 404 });
    }

    if (camp.status !== "AGUARDANDO") {
      throw Object.assign(
        new Error("O chaveamento só pode ser gerado para campeonatos em status AGUARDANDO."),
        { status: 409 }
      );
    }

    const partidasExistentes = await partidaRepository.findByCampeonato(campeonatoId);
    if (partidasExistentes.length > 0) {
      throw Object.assign(
        new Error("Este campeonato já possui partidas geradas."),
        { status: 409 }
      );
    }

    const participantes = await campeonatoRepository.findParticipantes(campeonatoId);

    if (!isPotenciaDeDois(participantes.length)) {
      throw Object.assign(
        new Error(
          `O mata-mata exige uma quantidade de participantes em potência de 2 (2, 4, 8, 16...). Atual: ${participantes.length}.`
        ),
        { status: 400 }
      );
    }

    const sorteados = embaralhar(participantes.map((item) => item.participante));
    const partidasRodada1 = [];

    for (let i = 0; i < sorteados.length; i += 2) {
      partidasRodada1.push({
        campeonatoId,
        participanteAId: sorteados[i].id,
        participanteBId: sorteados[i + 1].id,
        rodada: 1,
        status: "AGUARDANDO"
      });
    }

    await partidaRepository.createBatch(partidasRodada1);
    await campeonatoRepository.update(campeonatoId, { status: "EM_ANDAMENTO" });

    return await this.getChaveamento(campeonatoId);
  }

  // Simula todas as partidas AGUARDANDO da rodada atual e avança o chaveamento
  async simularRodada(campeonatoId) {
    const camp = await campeonatoRepository.findById(campeonatoId);

    if (!camp) {
      throw Object.assign(new Error("Campeonato não encontrado."), { status: 404 });
    }

    if (camp.status === "FINALIZADO") {
      throw Object.assign(
        new Error("Este campeonato já foi finalizado."),
        { status: 409 }
      );
    }

    if (camp.status !== "EM_ANDAMENTO") {
      throw Object.assign(
        new Error("Gere o chaveamento antes de simular uma rodada."),
        { status: 400 }
      );
    }

    const partidas = await partidaRepository.findByCampeonato(campeonatoId);
    const pendentes = partidas.filter((p) => p.status === "AGUARDANDO");

    if (!pendentes.length) {
      throw Object.assign(
        new Error("Não há partidas pendentes para simular."),
        { status: 409 }
      );
    }

    const rodadaAtual = Math.min(...pendentes.map((p) => p.rodada));
    const partidasDaRodada = pendentes.filter((p) => p.rodada === rodadaAtual);

    const participantes = await this.montarParticipantesComForca(campeonatoId);
    const byId = new Map(participantes.map((p) => [p.id, p]));

    const vencedores = [];

    for (const jogo of partidasDaRodada) {
      const partA = byId.get(jogo.participanteAId);
      const partB = byId.get(jogo.participanteBId);

      if (!partA || !partB) {
        throw Object.assign(
          new Error("Participantes da partida não encontrados."),
          { status: 500 }
        );
      }

      const resultado = simularConfronto(partA, partB);

      await partidaRepository.update(jogo.id, {
        placarA: resultado.placarA,
        placarB: resultado.placarB,
        vencedorId: resultado.vencedorId,
        status: "FINALIZADA"
      });

      vencedores.push(resultado.vencedorId);
    }

    if (vencedores.length === 1) {
      await campeonatoRepository.update(campeonatoId, { status: "FINALIZADO" });
    } else if (vencedores.length > 1) {
      const proximasPartidas = [];
      for (let i = 0; i < vencedores.length; i += 2) {
        proximasPartidas.push({
          campeonatoId,
          participanteAId: vencedores[i],
          participanteBId: vencedores[i + 1],
          rodada: rodadaAtual + 1,
          status: "AGUARDANDO"
        });
      }
      await partidaRepository.createBatch(proximasPartidas);
    }

    return await this.getChaveamento(campeonatoId);
  }

  // Simula todo o campeonato restante de uma só vez (útil para PvP ou execução rápida)
  async simularTudo(campeonatoId) {
    let camp = await campeonatoRepository.findById(campeonatoId);

    if (!camp) {
      throw Object.assign(new Error("Campeonato não encontrado."), { status: 404 });
    }

    if (camp.status === "AGUARDANDO") {
      await this.gerarChaveamento(campeonatoId);
      camp = await campeonatoRepository.findById(campeonatoId);
    }

    let chaveamento = await this.getChaveamento(campeonatoId);
    let guarda = 0;

    while (chaveamento.campeonato.status === "EM_ANDAMENTO" && guarda < 10) {
      chaveamento = await this.simularRodada(campeonatoId);
      guarda += 1;
    }

    return chaveamento;
  }

}

export default new PartidaService();
