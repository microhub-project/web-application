const API_BASE = window.location.port === "3333" ? "" : "http://localhost:3333";

let listaUsuarios = [];
let filtrosPreenchidos = false;
let filtrosEstaticosPreenchidos = false;

function escapeHtml(texto) {
    const caixa = document.createElement("div");
    caixa.textContent = texto;
    return caixa.innerHTML.split('"').join("&quot;").split("'").join("&#39;");
}

function mostrarAviso(mensagem, tipo) {
    if (typeof showToast === "function") {
        showToast(mensagem, tipo);
    }
}

function formatarDataHora(valor) {
    if (!valor) {
        return "—";
    }
    const data = new Date(valor);
    return data.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" });
}

function pegarDia(valor) {
    const data = new Date(valor);
    return data.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
}

function converterData(texto) {
    const partes = texto.split("/");
    if (partes.length !== 3) {
        return "";
    }

    const dia = partes[0];
    const mes = partes[1];
    let ano = partes[2];

    if (ano.length === 2) {
        ano = "20" + ano;
    }
    if (dia.length !== 2 || mes.length !== 2 || ano.length !== 4) {
        return "";
    }

    return ano + "-" + mes + "-" + dia;
}

function atualizarDataHora() {
    const agora = new Date();
    document.getElementById("data-atualizacao").textContent = agora.toLocaleString("pt-BR", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "America/Sao_Paulo"
    });
}

function obterFiltros() {
    const filtros = {};

    const data = converterData(document.getElementById("filtro-data").value.trim());
    const instancia = document.getElementById("filtro-instancia").value;
    const componente = document.getElementById("filtro-componente").value;
    const severidade = document.getElementById("filtro-severidade").value;
    const status = document.getElementById("filtro-status").value;
    const resolvidoPor = document.getElementById("filtro-resolvido-por").value;

    if (data !== "") filtros.data = data;
    if (instancia !== "Todos") filtros.instancia = instancia;
    if (componente !== "Todos") filtros.componente = componente;
    if (severidade !== "Todos") filtros.severidade = severidade;
    if (status !== "Todos") filtros.status = status;
    if (resolvidoPor !== "Todos") filtros.resolvido_por = resolvidoPor;

    return filtros;
}

function preencherSelect(id, opcoes) {
    const select = document.getElementById(id);
    const valorAtual = select.value;

    select.innerHTML = '<option value="Todos">Todos</option>';
    for (let i = 0; i < opcoes.length; i++) {
        select.innerHTML += `<option value="${opcoes[i].valor}">${opcoes[i].texto}</option>`;
    }

    select.value = valorAtual;
    if (select.value === "") {
        select.value = "Todos";
    }
}

function preencherFiltros(alertas) {
    if (filtrosEstaticosPreenchidos === false) {
        preencherSelect("filtro-severidade", [
            { valor: "2", texto: "Crítico" },
            { valor: "1", texto: "Atenção" }
        ]);
        preencherSelect("filtro-status", [
            { valor: "1", texto: "Pendente" },
            { valor: "2", texto: "Em trabalho" },
            { valor: "3", texto: "Resolvido" }
        ]);
        filtrosEstaticosPreenchidos = true;
    }

    if (filtrosPreenchidos === false && alertas.length > 0) {
        const instancias = [];
        const componentes = [];

        for (let i = 0; i < alertas.length; i++) {
            if (alertas[i].instancia && !instancias.includes(alertas[i].instancia)) {
                instancias.push(alertas[i].instancia);
            }
            if (alertas[i].componente && !componentes.includes(alertas[i].componente)) {
                componentes.push(alertas[i].componente);
            }
        }
        instancias.sort();
        componentes.sort();

        const opcoesInstancia = [];
        for (let i = 0; i < instancias.length; i++) {
            opcoesInstancia.push({ valor: instancias[i], texto: instancias[i] });
        }

        const opcoesComponente = [];
        for (let i = 0; i < componentes.length; i++) {
            opcoesComponente.push({ valor: componentes[i], texto: componentes[i] });
        }

        preencherSelect("filtro-instancia", opcoesInstancia);
        preencherSelect("filtro-componente", opcoesComponente);

        filtrosPreenchidos = true;
    }

    const opcoesUsuario = [];
    for (let i = 0; i < listaUsuarios.length; i++) {
        opcoesUsuario.push({ valor: listaUsuarios[i].uuid, texto: listaUsuarios[i].nome });
    }
    preencherSelect("filtro-resolvido-por", opcoesUsuario);
}

function atualizarKpis(resumo) {
    const ativos = Number(resumo?.ativos ?? 0);
    const criticos = Number(resumo?.criticosAtivos ?? 0);
    const atencao = Number(resumo?.atencaoAtivos ?? 0);
    const resolvidosHoje = Number(resumo?.resolvidosHoje ?? 0);

    document.getElementById("valor-ativos").textContent = ativos;
    document.getElementById("valor-criticos").textContent = criticos;
    document.getElementById("valor-atencao").textContent = atencao;
    document.getElementById("valor-resolvidos").textContent = resolvidosHoje;
}

async function getAlerts() {
    const token = sessionStorage.getItem("JWT_TOKEN");
    if (!token) {
        if (typeof logout === "function") logout();
        return;
    }

    try {
        const params = new URLSearchParams(obterFiltros()).toString();
        let url = API_BASE + "/alerts/listar";
        if (params !== "") {
            url += "?" + params;
        }

        const res = await fetch(url, {
            headers: {
                "Content-Type": "application/json",
                "Authorization": "Bearer " + token
            }
        });

        if (res.status === 401 || res.status === 403) {
            if (typeof logout === "function") logout();
            return;
        }

        const body = await res.json();

        if (!res.ok) {
            mostrarAviso(body.message || "Erro ao buscar alertas", "warning");
            return;
        }

        const alertas = body.data.alerts || [];
        listaUsuarios = body.data.usuarios || [];

        atualizarDataHora();
        atualizarKpis(body.data.resumo);
        preencherFiltros(alertas);
        renderAlerts(alertas);
        getRanking();
    } catch (erro) {
        console.error(erro);
        mostrarAviso("Erro ao carregar os alertas.", "error");
    }
}

async function resolverAlerta(alertUuid, select) {
    const usuarioUuid = select.value;
    if (usuarioUuid === "") {
        return;
    }

    const token = sessionStorage.getItem("JWT_TOKEN");
    select.disabled = true;

    try {
        const res = await fetch(API_BASE + "/alerts/resolver", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": "Bearer " + token
            },
            body: JSON.stringify({
                uuid: alertUuid,
                resolvido_por: usuarioUuid
            })
        });

        const body = await res.json();

        if (!res.ok) {
            select.disabled = false;
            select.value = "";
            mostrarAviso(body.message || "Não foi possível resolver o alerta.", "warning");
            return;
        }

        mostrarAviso(body.message, "success");
        getAlerts();
    } catch (erro) {
        console.error(erro);
        select.disabled = false;
        mostrarAviso("Erro ao atualizar o alerta.", "error");
    }
}

async function concluirAlerta(alertUuid, botao) {
    if (!confirm("Deseja concluir este alerta?")) {
        return;
    }

    const token = sessionStorage.getItem("JWT_TOKEN");
    botao.disabled = true;

    try {
        const res = await fetch(API_BASE + "/alerts/concluir", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": "Bearer " + token
            },
            body: JSON.stringify({
                uuid: alertUuid
            })
        });

        const body = await res.json();

        if (!res.ok) {
            botao.disabled = false;
            mostrarAviso(body.message || "Não foi possível concluir o alerta.", "warning");
            return;
        }

        mostrarAviso(body.message, "success");
        getAlerts();
    } catch (erro) {
        console.error(erro);
        botao.disabled = false;
        mostrarAviso("Erro ao concluir o alerta.", "error");
    }
}

let graficoRanking = null;

const corCritico = "#f44336";
const corAtencao = "#ffd54f";

const pluginNumeroNasBarras = {
    id: "numeroNasBarras",
    afterDatasetsDraw(chart) {
        const ctx = chart.ctx;
        const datasets = chart.data.datasets;

        ctx.save();
        ctx.font = "bold 12px monospace";
        ctx.textBaseline = "middle";

        for (let d = 0; d < datasets.length; d++) {
            const barras = chart.getDatasetMeta(d).data;
            ctx.textAlign = "center";
            ctx.fillStyle = d === 0 ? "#ffffff" : "#1e293b";

            for (let i = 0; i < barras.length; i++) {
                const valor = datasets[d].data[i];
                const largura = Math.abs(barras[i].x - barras[i].base);
                if (valor > 0 && largura >= 18) {
                    ctx.fillText(valor, (barras[i].x + barras[i].base) / 2, barras[i].y);
                }
            }
        }

        ctx.font = "bold 14px monospace";
        ctx.fillStyle = "#1e293b";
        ctx.textAlign = "left";

        for (let i = 0; i < chart.data.labels.length; i++) {
            let fimDaBarra = 0;
            let total = 0;
            for (let d = 0; d < datasets.length; d++) {
                const barra = chart.getDatasetMeta(d).data[i];
                fimDaBarra = Math.max(fimDaBarra, barra.x);
                total += datasets[d].data[i];
            }
            ctx.fillText(total, fimDaBarra + 6, chart.getDatasetMeta(0).data[i].y);
        }
        ctx.restore();
    }
};

function renderRanking(ranking) {
    const canvas = document.getElementById("ranking-grafico");
    const vazio = document.getElementById("ranking-vazio");

    if (canvas === null || vazio === null || typeof Chart === "undefined") {
        return;
    }

    const nomes = [];
    const criticos = [];
    const atencao = [];

    for (let i = 0; i < ranking.length; i++) {
        nomes.push(ranking[i].instancia);
        criticos.push(Number(ranking[i].criticos));
        atencao.push(Number(ranking[i].atencao));
    }

    if (ranking.length === 0) {
        vazio.style.display = "flex";
    } else {
        vazio.style.display = "none";
    }

    if (graficoRanking === null) {
        graficoRanking = new Chart(canvas, {
            type: "bar",
            data: {
                labels: nomes,
                datasets: [
                    { label: "Crítico", data: criticos, backgroundColor: corCritico, barPercentage: 0.6 },
                    { label: "Atenção", data: atencao, backgroundColor: corAtencao, barPercentage: 0.6 }
                ]
            },
            options: {
                indexAxis: "y",
                maintainAspectRatio: false,
                layout: { padding: { right: 24 } },
                plugins: { legend: { display: false } },
                scales: {
                    x: { display: false, stacked: true, beginAtZero: true },
                    y: {
                        stacked: true,
                        grid: { display: false },
                        border: { display: false },
                        ticks: {
                            callback: function (valor) {
                                const nome = this.getLabelForValue(valor);
                                if (nome.length > 16) {
                                    return nome.slice(0, 15) + "…";
                                }
                                return nome;
                            }
                        }
                    }
                }
            },
            plugins: [pluginNumeroNasBarras]
        });
    } else {
        graficoRanking.data.labels = nomes;
        graficoRanking.data.datasets[0].data = criticos;
        graficoRanking.data.datasets[1].data = atencao;
        graficoRanking.update();
    }
}

async function getRanking() {
    const token = sessionStorage.getItem("JWT_TOKEN");
    if (!token) {
        return;
    }

    try {
        const res = await fetch(API_BASE + "/alerts/ranking", {
            headers: {
                "Content-Type": "application/json",
                "Authorization": "Bearer " + token
            }
        });

        const body = await res.json();

        if (!res.ok) {
            mostrarAviso(body.message || "Erro ao buscar o ranking", "warning");
            return;
        }

        renderRanking(body.data);
    } catch (erro) {
        console.error(erro);
        mostrarAviso("Erro ao carregar o ranking.", "error");
    }
}

function criarBadgeSeveridade(prioridade) {
    const valor = Number(prioridade);
    if (valor === 2) {
        return `<span class="inline-flex items-center justify-center gap-1 px-2 py-0.5 bg-pink-100 text-red-700 border border-red-700 rounded-xl font-medium text-[10px]"><i class="ph-fill ph-circle text-[6px]"></i>Crítico</span>`;
    }
    if (valor === 1) {
        return `<span class="inline-flex items-center justify-center gap-1 px-2 py-0.5 bg-amber-50 text-amber-600 border border-amber-500 rounded-xl font-medium text-[10px]"><i class="ph-fill ph-circle text-[6px]"></i>Atenção</span>`;
    }
    return "—";
}

function criarBadgeStatus(status) {
    const valor = Number(status);
    if (valor === 3) {
        return `<span class="inline-flex items-center justify-center shrink-0 px-2.5 py-0.5 bg-green-100 text-green-800 border border-green-800 rounded-xl font-medium">Resolvido</span>`;
    }
    if (valor === 2) {
        return `<span class="inline-flex items-center justify-center shrink-0 px-2.5 py-0.5 bg-amber-100 text-amber-600 border border-amber-500 rounded-xl font-medium">Em trabalho</span>`;
    }
    return `<span class="inline-flex items-center justify-center shrink-0 px-2.5 py-0.5 bg-pink-100 text-red-700 border border-red-700 rounded-xl font-medium">Pendente</span>`;
}

function criarSelectUsuarios(alertUuid, classes) {
    let html = `<select onchange="resolverAlerta('${alertUuid}', this)" class="${classes}">`;
    html += '<option value="">Selecionar</option>';

    for (let i = 0; i < listaUsuarios.length; i++) {
        html += `<option value="${escapeHtml(listaUsuarios[i].uuid)}">${escapeHtml(listaUsuarios[i].nome)}</option>`;
    }

    html += "</select>";
    return html;
}

function pegarNomeResponsavel(alerta) {
    if (!alerta.resolvido_por) {
        if (Number(alerta.status) === 3) {
            return "Resolvido pelo sistema";
        }
        return "—";
    }

    for (let i = 0; i < listaUsuarios.length; i++) {
        if (listaUsuarios[i].uuid === alerta.resolvido_por) {
            return listaUsuarios[i].nome;
        }
    }
    return "—";
}

function obterLimiteExibido(alerta) {
    if (alerta.valor_detectado !== null && alerta.limite_minimo !== null && Number(alerta.valor_detectado) <= Number(alerta.limite_minimo)) {
        return alerta.limite_minimo;
    }
    if (alerta.limite_maximo !== null) {
        return alerta.limite_maximo;
    }
    if (alerta.limite_minimo !== null) {
        return alerta.limite_minimo;
    }
    return "—";
}

function renderAlerts(alertas) {
    const mobileContainer = document.getElementById("alertsMobileContainer");
    const tableBody = document.getElementById("alertsTableBody");

    if (alertas.length === 0) {
        mobileContainer.innerHTML = `<div class="bg-slate-50 border border-blue-900 rounded-2xl p-6 text-center text-xs text-slate-500">Nenhum alerta encontrado.</div>`;
        tableBody.innerHTML = `<div class="py-8 text-center text-xs text-slate-500">Nenhum alerta encontrado.</div>`;
        return;
    }

    let cardsHtml = "";
    let linhasHtml = "";

    for (let i = 0; i < alertas.length; i++) {
        const alerta = alertas[i];
        const status = Number(alerta.status);
        const resolvido = status === 3;

        const criadoEm = formatarDataHora(alerta.criado_em);
        let resolvidoEm = "—";
        if (resolvido) {
            resolvidoEm = formatarDataHora(alerta.data_hora_resolvido);
        }
        if (status === 2) {
            resolvidoEm = `<button onclick="concluirAlerta('${escapeHtml(alerta.uuid)}', this)" class="bg-green-100 text-green-800 border border-green-800 rounded-lg px-3 py-1 text-xs font-medium cursor-pointer hover:bg-green-200">Concluir</button>`;
        }
        const instancia = escapeHtml(alerta.instancia || "—");
        const componente = escapeHtml(alerta.componente || "—");
        const valor = alerta.valor_detectado === null ? "—" : alerta.valor_detectado;
        const limite = obterLimiteExibido(alerta);

        const badgeSeveridade = criarBadgeSeveridade(alerta.prioridade);
        const badgeStatus = criarBadgeStatus(status);

        let responsavelCard;
        let responsavelLinha;
        if (status !== 1) {
            const nome = escapeHtml(pegarNomeResponsavel(alerta));
            responsavelCard = `<span>${nome}</span>`;
            responsavelLinha = `<div class="col-span-1 text-center leading-tight">${nome}</div>`;
        } else {
            responsavelCard = criarSelectUsuarios(alerta.uuid, "mt-1 bg-white border border-slate-300 rounded-lg px-2 py-0.5 text-slate-700 outline-none");
            responsavelLinha = `<div class="col-span-1 flex justify-center pr-1">
                    ${criarSelectUsuarios(alerta.uuid, "w-full max-w-[105px] bg-white border border-slate-300 rounded-lg px-2 py-1 text-slate-700 outline-none")}
               </div>`;
        }

        cardsHtml += `
            <div class="bg-slate-50 border border-blue-900 rounded-2xl p-4 shadow-sm flex flex-col gap-3 text-xs text-slate-700">
                <div class="flex items-center justify-between gap-2 pb-2 border-b border-slate-200">
                    <span class="font-semibold text-slate-900">${criadoEm}</span>
                    ${badgeSeveridade}
                </div>
                <div class="grid grid-cols-2 gap-2">
                    <div>
                        <span class="text-slate-500 font-semibold block">Instância</span>
                        <span>${instancia}</span>
                    </div>
                    <div>
                        <span class="text-slate-500 font-semibold block">Componente</span>
                        <span>${componente}</span>
                    </div>
                    <div>
                        <span class="text-slate-500 font-semibold block">Valor</span>
                        <span>${valor}</span>
                    </div>
                    <div>
                        <span class="text-slate-500 font-semibold block">Limite</span>
                        <span>${limite}</span>
                    </div>
                    <div>
                        <span class="text-slate-500 font-semibold block">Status</span>
                        ${badgeStatus}
                    </div>
                    <div>
                        <span class="text-slate-500 font-semibold block">Resolvido por</span>
                        ${responsavelCard}
                    </div>
                </div>
                <div class="pt-2 border-t border-slate-200 flex items-center justify-between gap-2">
                    <span class="text-slate-500 font-semibold">Resolvido em</span>
                    <span>${resolvidoEm}</span>
                </div>
            </div>
        `;

        linhasHtml += `
            <div class="grid grid-cols-12 gap-2 py-4 text-xs items-center text-slate-700">
                <div class="col-span-2 break-words leading-tight">${criadoEm}</div>
                <div class="col-span-2 text-center truncate">${instancia}</div>
                <div class="col-span-1 text-center leading-tight">${componente}</div>
                <div class="col-span-1 text-center">${valor}</div>
                <div class="col-span-1 text-center">${limite}</div>
                <div class="col-span-1 flex justify-center">${badgeSeveridade}</div>
                <div class="col-span-1 flex justify-center">${badgeStatus}</div>
                <div class="col-span-2 text-center leading-tight">${resolvidoEm}</div>
                ${responsavelLinha}
            </div>
        `;
    }

    mobileContainer.innerHTML = cardsHtml;
    tableBody.innerHTML = linhasHtml;
}

document.addEventListener("DOMContentLoaded", function () {
    const idsFiltros = [
        "filtro-data",
        "filtro-instancia",
        "filtro-componente",
        "filtro-severidade",
        "filtro-status",
        "filtro-resolvido-por"
    ];

    for (let i = 0; i < idsFiltros.length; i++) {
        document.getElementById(idsFiltros[i]).addEventListener("change", getAlerts);
    }

    getAlerts();

    setInterval(function () {
        if (document.activeElement.tagName === "SELECT") {
            return;
        }
        getAlerts();
    }, 30000);
});
