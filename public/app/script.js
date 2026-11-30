function minutosAtras(min) {
  return new Date(Date.now() - min * 60 * 1000).toISOString();
}

function diaRelativo(diasAtras) {
  const d = new Date();
  d.setDate(d.getDate() - diasAtras);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0')
  ].join('-');
}

const dadosExemplo = {
  totalInstancias: 10,

  alertas: { criticosAtivos: 2, atencaoAtivos: 2, em30Dias: 112 },

  componenteMaisAlertado: { nome: 'CPU', total: 45, percentual: 40 },

  horarioDePico: { diaSemana: 6, hora: 20, total: 9 },

  variacaoSemanal: { atual: 44, anterior: 35, percentual: 26 },

  cargaEquipe: { chegaram: 44, percentual: 131 },

  alertasAtivos: [
    { severidade: 'critico', instanciaUuid: 'uuid-1', instancia: 'pagamento-01', componente: 'CPU', valor: 94, unidade: '%', criadoEm: minutosAtras(12) },
    { severidade: 'atencao', instanciaUuid: 'uuid-2', instancia: 'notificação-01', componente: 'RAM', valor: 88, unidade: '%', criadoEm: minutosAtras(24) },
    { severidade: 'atencao', instanciaUuid: 'uuid-3', instancia: 'autenticação-03', componente: 'Upload', valor: 95, unidade: 'Mbps', criadoEm: minutosAtras(60) },
    { severidade: 'atencao', instanciaUuid: 'uuid-4', instancia: 'usuario-02', componente: 'CPU', valor: 82, unidade: '%', criadoEm: minutosAtras(180) }
  ],

  alertasPorInstancia: [
    { instanciaUuid: 'uuid-1', instancia: 'pagamento-01', total: 6, criticos: 4, atencao: 2 },
    { instanciaUuid: 'uuid-2', instancia: 'notificação-01', total: 4, criticos: 1, atencao: 3 },
    { instanciaUuid: 'uuid-3', instancia: 'autenticação-03', total: 2, criticos: 0, atencao: 2 }
  ],

  volume7Dias: [
    { dia: diaRelativo(6), criticos: 5, atencao: 3 },
    { dia: diaRelativo(5), criticos: 4, atencao: 2 },
    { dia: diaRelativo(4), criticos: 2, atencao: 1 },
    { dia: diaRelativo(3), criticos: 4, atencao: 3 },
    { dia: diaRelativo(2), criticos: 2, atencao: 2 },
    { dia: diaRelativo(1), criticos: 5, atencao: 3 },
    { dia: diaRelativo(0), criticos: 1, atencao: 2 }
  ],

  capacidadeMedia: 4.8,

  alertasPorComponente: [
    { nome: 'CPU', total: 23 },
    { nome: 'RAM', total: 11 },
    { nome: 'Upload', total: 3 },
    { nome: 'Download', total: 2 },
    { nome: 'Outros', total: 1 }
  ]
};

const USAR_DADOS_EXEMPLO = false;

async function buscarPainel() {
  if (USAR_DADOS_EXEMPLO) return dadosExemplo;

  const token = sessionStorage.getItem('JWT_TOKEN');

  if (!token) {
    logout();
    throw new Error('Sessão inválida');
  }

  const resposta = await fetch('/dashboard', {
    method: 'GET',
    headers: { 'Authorization': `Bearer ${token}` }
  });

  if (resposta.status === 401 || resposta.status === 403) {
    logout();
    throw new Error('Sessão expirada');
  }

  if (!resposta.ok) {
    throw new Error(`Erro ${resposta.status} ao carregar o dashboard`);
  }

  return await resposta.json();
}

const iconePorComponente = {
  'CPU': 'ph-cpu',
  'Frequência da CPU': 'ph-gauge',
  'RAM': 'ph-memory',
  'Swap': 'ph-swap',
  'Upload': 'ph-box-arrow-up',
  'Download': 'ph-box-arrow-down',
  'Disco': 'ph-hard-drive',
  'Processos': 'ph-list-checks',
  'Processos zumbi': 'ph-skull'
};

const coresRosca = ['#BC4C96', '#F97316', '#3b82f6', '#22c55e'];
const corOutros = '#94a3b8';

const corCritico = '#f44336';
const corAtencao = '#ffd54f';

function escapeHtml(texto) {
  const caixa = document.createElement('div');
  caixa.textContent = texto;
  return caixa.innerHTML.split('"').join('&quot;').split("'").join('&#39;');
}

function plural(n, singular, pluralTexto) {
  if (n === 1) {
    return singular;
  }
  return pluralTexto;
}

function renderizarCabecalho(dados) {
  document.getElementById('total-instancias').innerText =
    `${dados.totalInstancias} ${plural(dados.totalInstancias, 'instância monitorada', 'instâncias monitoradas')}`;

  document.getElementById('data-atualizacao').innerText = new Date().toLocaleString('pt-BR', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
  });
}

function renderizarCardAlertas(alertas) {
  const criticosAtivos = alertas.criticosAtivos;
  const atencaoAtivos = alertas.atencaoAtivos;
  const em30Dias = alertas.em30Dias;

  const total = criticosAtivos + atencaoAtivos;
  const card = document.getElementById('card-alerta');
  const temAlerta = total > 0;

  const texto = document.getElementById('texto-alerta');
  const rodape = document.getElementById('mes-alerta');

  document.getElementById('valor-alerta').innerText = total;
  rodape.innerText = `${em30Dias} em 30 dias`;

  const classeCritico = temAlerta ? 'text-red-700' : '';
  const classeAtencao = temAlerta ? 'text-amber-600' : '';
  texto.innerHTML =
    `<span class="${classeCritico}">${criticosAtivos} ${plural(criticosAtivos, 'Crítico', 'Críticos')}</span>` +
    ` • <span class="${classeAtencao}">${atencaoAtivos} Em Atenção</span>`;

  card.classList.toggle('bg-red-50', temAlerta);
  card.classList.toggle('border-red-700', temAlerta);
  card.classList.toggle('text-red-700', temAlerta);
  card.classList.toggle('text-slate-900', !temAlerta);
  card.classList.toggle('bg-slate-100', !temAlerta);
  card.classList.toggle('border-blue-900', !temAlerta);

  rodape.classList.toggle('bg-red-100', temAlerta);
  rodape.classList.toggle('text-red-700', temAlerta);
  rodape.classList.toggle('border-red-300', temAlerta);
  rodape.classList.toggle('bg-slate-200', !temAlerta);
  rodape.classList.toggle('text-slate-600', !temAlerta);
  rodape.classList.toggle('border-slate-300', !temAlerta);
}

function renderizarCardMaisAlertado(componente) {
  const icone = document.getElementById('icone-mais-alertado');
  const valor = document.getElementById('valor-mais-alertado');
  const detalhe = document.getElementById('detalhe-mais-alertado');
  const barra = document.getElementById('barra-mais-alertado');

  if (!componente) {
    valor.innerText = '—';
    detalhe.innerText = 'Sem alertas';
    barra.style.width = '0%';
    valor.classList.add('text-slate-400');
    valor.classList.remove('text-red-700');
    return;
  }

  const nomeDoIcone = iconePorComponente[componente.nome] || 'ph-question';
  icone.className = `ph-bold ${nomeDoIcone} absolute top-3 right-3 text-lg p-2 rounded border border-current`;

  valor.innerText = componente.nome;
  detalhe.innerText = `${componente.total} ${plural(componente.total, 'alerta', 'alertas')} • ${componente.percentual}%`;
  barra.style.width = `${componente.percentual}%`;
  valor.classList.add('text-red-700');
  valor.classList.remove('text-slate-400');
}

const diasDaSemana = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

function renderizarCardPico(pico) {
  const valor = document.getElementById('valor-pico');
  const detalhe = document.getElementById('detalhe-pico');

  if (!pico) {
    valor.innerText = '—';
    detalhe.innerText = 'Sem alertas';
    valor.classList.add('text-slate-400');
    return;
  }

  const proximaHora = (pico.hora + 1) % 24;
  valor.innerText = `${diasDaSemana[pico.diaSemana - 1]} ${pico.hora}h`;
  detalhe.innerText = `${pico.total} ${plural(pico.total, 'alerta', 'alertas')} • ${pico.hora}h–${proximaHora}h`;
  valor.classList.remove('text-slate-400');
}

function renderizarCardVariacao(variacao) {
  const icone = document.getElementById('icone-variacao');
  const valor = document.getElementById('valor-variacao');
  const detalhe = document.getElementById('detalhe-variacao');
  const anterior = document.getElementById('anterior-variacao');

  detalhe.innerText = `${variacao.atual} ${plural(variacao.atual, 'alerta', 'alertas')}`;
  anterior.innerText = `semana passada: ${variacao.anterior}`;

  valor.classList.remove('text-slate-400', 'text-red-700', 'text-green-700', 'text-blue-900');

  let nomeDoIcone = 'ph-minus';

  if (variacao.percentual === null) {
    valor.innerText = '—';
    valor.classList.add('text-slate-400');
  } else if (variacao.percentual > 0) {
    valor.innerText = `↑ ${variacao.percentual}%`;
    valor.classList.add('text-red-700');
    nomeDoIcone = 'ph-trend-up';
  } else if (variacao.percentual < 0) {
    valor.innerText = `↓ ${Math.abs(variacao.percentual)}%`;
    valor.classList.add('text-green-700');
    nomeDoIcone = 'ph-trend-down';
  } else {
    valor.innerText = '0%';
    valor.classList.add('text-blue-900');
  }

  icone.className = `ph-bold ${nomeDoIcone} absolute top-3 right-3 text-lg p-2 rounded border border-current`;
}

function renderizarCardCarga(carga) {
  const card = document.getElementById('card-carga');
  const valor = document.getElementById('valor-carga');
  const status = document.getElementById('status-carga');
  const barra = document.getElementById('barra-carga');
  const rodape = document.getElementById('rodape-carga');

  rodape.classList.remove('bg-red-100', 'text-red-700', 'border-red-300', 'bg-green-100', 'text-green-700', 'border-green-300');
  rodape.classList.add('bg-slate-200', 'text-slate-600', 'border-slate-300');
  card.classList.remove('bg-red-50', 'border-red-700', 'text-red-700');
  card.classList.add('bg-blue-50', 'border-blue-900', 'text-blue-900');
  valor.classList.remove('text-slate-400', 'text-red-700', 'text-green-700');
  barra.classList.remove('bg-red-600', 'bg-green-600');
  status.classList.remove('text-red-700', 'text-green-700', 'font-bold');
  status.classList.add('text-slate-600');

  if (carga.percentual === null) {
    valor.innerText = '—';
    status.innerText = 'Sem dados da equipe';
    barra.style.width = '0%';
    valor.classList.add('text-slate-400');
    return;
  }

  valor.innerText = `${carga.percentual}%`;

  let largura = (carga.percentual / 150) * 100;
  if (largura > 100) {
    largura = 100;
  }
  barra.style.width = `${largura}%`;

  if (carga.percentual > 100) {
    status.innerHTML = '<i class="ph-bold ph-warning"></i> Sobrecarga';
    status.classList.remove('text-slate-600');
    status.classList.add('text-red-700', 'font-bold');
    valor.classList.add('text-red-700');
    barra.classList.add('bg-red-600');
    card.classList.remove('bg-blue-50', 'border-blue-900', 'text-blue-900');
    card.classList.add('bg-red-50', 'border-red-700', 'text-red-700');
    rodape.classList.remove('bg-slate-200', 'text-slate-600', 'border-slate-300');
    rodape.classList.add('bg-red-100', 'text-red-700', 'border-red-300');
  } else {
    status.innerHTML = '<i class="ph-bold ph-check-circle"></i> Dentro da capacidade';
    status.classList.remove('text-slate-600');
    status.classList.add('text-green-700');
    valor.classList.add('text-green-700');
    barra.classList.add('bg-green-600');
    rodape.classList.remove('bg-slate-200', 'text-slate-600', 'border-slate-300');
    rodape.classList.add('bg-green-100', 'text-green-700', 'border-green-300');
  }
}

function formatarDuracao(dataIso) {
  const minutos = Math.max(0, Math.floor((Date.now() - new Date(dataIso).getTime()) / 60000));

  if (minutos < 60) return `há ${minutos} min`;

  const horas = Math.floor(minutos / 60);
  if (horas < 24) return `há ${horas} ${plural(horas, 'hora', 'horas')}`;

  const dias = Math.floor(horas / 24);
  return `há ${dias} ${plural(dias, 'dia', 'dias')}`;
}

function renderizarTabelaAlertas(alertas) {
  const corpo = document.getElementById('tabela-alertas-ativos');

  if (alertas.length === 0) {
    corpo.innerHTML = `<tr><td colspan="4" class="py-8 text-center text-slate-500">Nenhum alerta ativo no momento.</td></tr>`;
    return;
  }

  corpo.innerHTML = alertas.map(function (a) {
    const critico = a.severidade === 'critico';

    const pill = critico
      ? `<span class="inline-flex items-center gap-2 text-base font-bold bg-red-50 text-red-700 border border-red-700 rounded-full px-3 py-1"><span class="size-2 rounded-full bg-red-600"></span>Crítico</span>`
      : `<span class="inline-flex items-center gap-2 text-base font-bold bg-amber-50 text-amber-800 border border-amber-500 rounded-full px-3 py-1"><span class="size-2 rounded-full bg-amber-500"></span>Atenção</span>`;

    const link = `../app/instance-analysis/index.html?uuid=${encodeURIComponent(a.instanciaUuid)}`;

    return `
      <tr class="border-b border-slate-200 last:border-0">
        <td class="py-2 pr-4">${pill}</td>
        <td class="py-2 pr-4"><a href="${link}" class="font-bold  hover:text-blue-700">${escapeHtml(a.instancia)}</a></td>
        <td class="py-2 pr-4">${escapeHtml(a.componente)} - ${a.valor}${a.unidade === '%' ? '%' : ' ' + escapeHtml(a.unidade)}</td>
        <td class="py-2 text-slate-600">${formatarDuracao(a.criadoEm)}</td>
      </tr>`;
  }).join('');
}

function renderizarAlertasPorInstancia(instancias) {
  const area = document.getElementById('lista-alertas-instancia');

  if (instancias.length === 0) {
    area.innerHTML = `<p class="text-slate-500">Nenhum alerta nos últimos 30 dias.</p>`;
    return;
  }

  const totais = instancias.map(function (i) {
    return i.total;
  });
  const maior = Math.max(...totais);

  area.innerHTML = instancias.map(function (inst) {
    const larguraTotal = (inst.total / maior) * 100;
    const parteCritica = (inst.criticos / inst.total) * 100;
    const parteAtencao = (inst.atencao / inst.total) * 100;
    const detalhe = `${inst.criticos} ${plural(inst.criticos, 'crítico', 'críticos')} • ${inst.atencao} em atenção`;

    const link = `../app/instance-analysis/index.html?uuid=${encodeURIComponent(inst.instanciaUuid)}`;

    return `
    <a href="${link}" class="flex flex-col gap-1.5 hover:text-blue-700" title="${detalhe}">
      <div class="flex justify-between items-baseline gap-3">
        <span class="truncate text-sm font-medium">${escapeHtml(inst.instancia)}</span>
        <span class="text-xs text-slate-500 whitespace-nowrap"><b class="text-base text-slate-900">${inst.total}</b> alertas</span>
      </div>
      <div class="h-2 bg-slate-200 rounded-full overflow-hidden">
        <div class="h-full flex rounded-full overflow-hidden" style="width: ${larguraTotal}%">
          <div class="h-full" style="width: ${parteCritica}%; background: ${corCritico}"></div>
          <div class="h-full" style="width: ${parteAtencao}%; background: ${corAtencao}"></div>
        </div>
      </div>
    </a>`;
  }).join('');
}

let graficoVolume;
let graficoComponente;

const pluginNumeroNasBarras = {
  id: 'numeroNasBarras',
  afterDatasetsDraw(chart) {
    const { ctx } = chart;
    const barras = chart.data.datasets
      .map(function (dataset, i) {
        return { dataset: dataset, meta: chart.getDatasetMeta(i) };
      })
      .filter(function (item) {
        return item.dataset.type === 'bar';
      });

    ctx.save();
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 8;

    ctx.font = 'bold 18px monospace';
    ctx.textBaseline = 'middle';
    barras.forEach(function (item, nivel) {
      const dataset = item.dataset;
      item.meta.data.forEach(function (barra, j) {
        const valor = dataset.data[j];
        const altura = Math.abs(barra.base - barra.y);
        if (valor > 0 && altura >= 18) {
          const y = (barra.y + barra.base) / 2;
          ctx.strokeStyle = dataset.backgroundColor[j];
          ctx.strokeText(valor, barra.x, y);
          ctx.fillStyle = nivel === 0 ? '#ffffff' : '#1e293b';
          ctx.fillText(valor, barra.x, y);
        }
      });
    });

    ctx.font = 'bold 18px monospace';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = '#1e293b';
    const quantosDias = chart.data.labels.length;
    for (let j = 0; j < quantosDias; j++) {
      const total = barras.reduce(function (soma, item) {
        return soma + item.dataset.data[j];
      }, 0);
      const alturas = barras.map(function (item) {
        return item.meta.data[j].y;
      });
      const topo = Math.min(...alturas);
      ctx.strokeStyle = '#f1f5f9';
      ctx.strokeText(total, barras[0].meta.data[j].x, topo - 4);
      ctx.fillText(total, barras[0].meta.data[j].x, topo - 4);
    }
    ctx.restore();
  }
};

function topoDoEixo(volume, capacidade) {
  const totais = volume.map(function (v) {
    return v.criticos + v.atencao;
  });
  return Math.max(capacidade, ...totais) + 1;
}

function rotuloDoDia(diaIso) {
  const data = new Date(`${diaIso}T00:00:00`);
  const semana = data.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '').toUpperCase();
  const diaMes = data.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
  return [semana, diaMes];
}

const corCriticoParcial = '#f2a5a1';
const corAtencaoParcial = '#f9e49c';

function renderizarGraficoVolume(volume, capacidade) {
  const canvas = document.getElementById('grafico-volume');
  if (!canvas) return;

  const indiceHoje = volume.length - 1;

  document.getElementById('legenda-capacidade').innerText = capacidade.toLocaleString('pt-BR');

  const ultimoDia = new Date(`${volume[indiceHoje].dia}T00:00:00`);
  document.getElementById('subtitulo-volume').innerText =
    `Ocorrências diárias em ${ultimoDia.toLocaleDateString('pt-BR', { month: 'long' })}`;

  const dados = {
    labels: volume.map(function (v) {
      return rotuloDoDia(v.dia);
    }),
    datasets: [
      {
        type: 'bar', label: 'Crítico', data: volume.map(function (v) { return v.criticos; }),
        backgroundColor: volume.map(function (v, i) {
          return i === indiceHoje ? corCriticoParcial : corCritico;
        }),
        borderRadius: 3, barPercentage: 0.55, order: 2
      },
      {
        type: 'bar', label: 'Atenção', data: volume.map(function (v) { return v.atencao; }),
        backgroundColor: volume.map(function (v, i) {
          return i === indiceHoje ? corAtencaoParcial : corAtencao;
        }),
        borderRadius: 3, barPercentage: 0.55, order: 2
      },
      {
        type: 'line', label: 'Capacidade média da equipe', data: volume.map(function () { return capacidade; }),
        borderColor: '#1e293b', borderWidth: 2, borderDash: [6, 4],
        pointRadius: 0, pointHoverRadius: 4, pointHitRadius: 8,
        order: 1
      }
    ]
  };

  if (graficoVolume) {
    graficoVolume.data = dados;
    graficoVolume.options.scales.y.suggestedMax = topoDoEixo(volume, capacidade);
    graficoVolume.update();
    return;
  }

  graficoVolume = new Chart(canvas, {
    data: dados,
    options: {
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        y: {
          beginAtZero: true,
          stacked: true,
          suggestedMax: topoDoEixo(volume, capacidade),
          ticks: { precision: 0 },
          grid: { color: '#cbd5e1' }
        },
        x: { stacked: true, grid: { display: false } }
      }
    },
    plugins: [pluginNumeroNasBarras]
  });
}

function renderizarGraficoComponente(itens) {
  const canvas = document.getElementById('grafico-componente');
  if (!canvas) return;

  const cores = itens.map(function (item, i) {
    if (item.nome === 'Outros') {
      return corOutros;
    }
    return coresRosca[i % coresRosca.length];
  });

  const dados = {
    labels: itens.map(function (i) {
      return i.nome;
    }),
    datasets: [{
      data: itens.map(function (i) {
        return i.total;
      }),
      backgroundColor: cores,
      borderWidth: 3,
      borderColor: '#f1f5f9',
      hoverOffset: 4,
      borderRadius: 5 
    }]
  };

  document.getElementById('legenda-componente').innerHTML = itens.map(function (item, i) {
    return `
    <li class="flex items-center justify-between gap-3">
      <span class="flex items-center gap-2 min-w-0">
        <span class="inline-block size-3 shrink-0 rounded-full" style="background:${cores[i]}"></span>
        <span class="truncate" title="${escapeHtml(item.nome)}">${escapeHtml(item.nome)}</span>
      </span>
      <span class="font-bold">${item.total}</span>
    </li>`;
  }).join('');

  if (graficoComponente) {
    graficoComponente.data = dados;
    graficoComponente.update();
    return;
  }

  graficoComponente = new Chart(canvas, {
    type: 'doughnut',
    data: dados,
    options: {
      maintainAspectRatio: false,
      cutout: '65%',
      plugins: { legend: { display: false } }
    }
  });
}

function renderizarPainel(dados) {
  renderizarCabecalho(dados);
  renderizarCardAlertas(dados.alertas);
  renderizarCardMaisAlertado(dados.componenteMaisAlertado);
  renderizarCardPico(dados.horarioDePico);
  renderizarCardVariacao(dados.variacaoSemanal);
  renderizarCardCarga(dados.cargaEquipe);
  renderizarTabelaAlertas(dados.alertasAtivos);
  renderizarAlertasPorInstancia(dados.alertasPorInstancia);
  renderizarGraficoVolume(dados.volume7Dias, dados.capacidadeMedia);
  renderizarGraficoComponente(dados.alertasPorComponente);
}

async function carregarPainel() {
  const erro = document.getElementById('erro-painel');

  try {
    const dados = await buscarPainel();
    erro.classList.add('hidden');
    renderizarPainel(dados);
  } catch (e) {
    console.error(e);
    erro.innerText = 'Não foi possível carregar o painel. Tente novamente em instantes.';
    erro.classList.remove('hidden');
  }
}

window.addEventListener('DOMContentLoaded', function () {
  carregarPainel();
  setInterval(carregarPainel, 60 * 1000);
});
