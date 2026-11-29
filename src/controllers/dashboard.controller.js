import dashboardModel from "../models/dashboard.model.js";

const nomeCurto = {
  cpu_percent: "CPU",
  cpu_frequency: "Frequência da CPU",
  ram_percent: "RAM",
  swap_memory_percent: "Swap",
  upload_traffic: "Upload",
  download_traffic: "Download",
  disk: "Disco",
  processes_qtd: "Processos",
  zombie_processes_percent: "Processos zumbi"
};

async function carregar(req, res) {
  const companyUUID = req.companyUUID;

  if (!companyUUID)
    return res.status(400).json({ message: "Empresa não identificada no token" });

  try {
    const totalInstancias = await dashboardModel.countInstancias(companyUUID);
    const top4 = await dashboardModel.getTop4Componentes(companyUUID);
    const resumo = await dashboardModel.getResumoAlertas(companyUUID);
    const pico = await dashboardModel.getHorarioDePico(companyUUID);
    const ativos = await dashboardModel.getAlertasAtivos(companyUUID);
    const porInstancia = await dashboardModel.getAlertasPorInstancia(companyUUID);
    const volume = await dashboardModel.getVolume7Dias(companyUUID);
    const resolvidosPelaEquipe = Number(await dashboardModel.getResolvidosPelaEquipe(companyUUID));

    const somaTop4 = top4.reduce(function (soma, c) {
      return soma + Number(c.em_30_dias);
    }, 0);
    const totalEm30Dias = Number(resumo.em_30_dias);
    const outros = totalEm30Dias - somaTop4;

    let componenteMaisAlertado = null;
    if (top4.length > 0 && Number(top4[0].em_30_dias) > 0) {
      const alertasDoPrimeiro = Number(top4[0].em_30_dias);
      componenteMaisAlertado = {
        nome: nomeCurto[top4[0].componente] || top4[0].componente,
        total: alertasDoPrimeiro,
        percentual: Math.round((alertasDoPrimeiro / totalEm30Dias) * 100)
      };
    }

    let horarioDePico = null;
    if (pico) {
      horarioDePico = {
        diaSemana: Number(pico.dia_semana),
        hora: Number(pico.hora),
        total: Number(pico.total)
      };
    }

    const ultimos7Dias = Number(resumo.ultimos_7_dias);
    const semanaAnterior = Number(resumo.semana_anterior);
    let percentualVariacao = null;
    if (semanaAnterior > 0) {
      percentualVariacao = Math.round(((ultimos7Dias - semanaAnterior) / semanaAnterior) * 100);
    }

    const capacidadePorDia = resolvidosPelaEquipe / 30;
    const capacidadeMedia = Math.round(capacidadePorDia * 10) / 10;

    const paraEquipe7Dias = Number(resumo.para_equipe_7_dias);
    let percentualCarga = null;
    if (capacidadePorDia > 0) {
      percentualCarga = Math.round((paraEquipe7Dias / (capacidadePorDia * 7)) * 100);
    }

    return res.status(200).json({
      totalInstancias: Number(totalInstancias),

      alertas: {
        criticosAtivos: Number(resumo.criticos_ativos),
        atencaoAtivos: Number(resumo.atencao_ativos),
        em30Dias: totalEm30Dias
      },

      componenteMaisAlertado: componenteMaisAlertado,

      horarioDePico: horarioDePico,

      variacaoSemanal: {
        atual: ultimos7Dias,
        anterior: semanaAnterior,
        percentual: percentualVariacao
      },

      cargaEquipe: {
        chegaram: paraEquipe7Dias,
        percentual: percentualCarga
      },

      alertasAtivos: ativos.map(function (a) {
        return {
          severidade: a.prioridade === 2 ? "critico" : "atencao",
          instanciaUuid: a.instancia_uuid,
          instancia: a.instancia,
          componente: nomeCurto[a.componente] || a.componente,
          valor: Number(a.valor_detectado),
          unidade: a.unidade_medida,
          criadoEm: a.criado_em
        };
      }),

      alertasPorComponente: [
        ...top4.map(function (c) {
          return {
            nome: nomeCurto[c.componente] || c.componente,
            total: Number(c.em_30_dias)
          };
        }),
        ...(outros > 0 ? [{ nome: "Outros", total: outros }] : [])
      ],

      alertasPorInstancia: porInstancia.map(function (i) {
        return {
          instanciaUuid: i.instancia_uuid,
          instancia: i.instancia,
          total: Number(i.em_30_dias),
          criticos: Number(i.criticos),
          atencao: Number(i.atencao)
        };
      }),

      volume7Dias: volume.map(function (v) {
        return {
          dia: v.dia,
          criticos: Number(v.criticos),
          atencao: Number(v.atencao)
        };
      }),

      capacidadeMedia: capacidadeMedia
    });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: "Erro ao carregar o dashboard" });
  }
}

export default {
  carregar
};
