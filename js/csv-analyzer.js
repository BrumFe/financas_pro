/**
 * Módulo de Análise e Categorização de Faturas CSV (Nubank / Bancos)
 * - Parser RFC-4180 (suporta valores entre aspas como "39,19" e "- 1.715,54")
 * - Ignora "Pagamento recebido" e abate estornos (ex: pré-autorizações Uber)
 * - Sincroniza automaticamente o total líquido com o Painel Mensal
 */
let regrasCSV = StorageService.obterRegrasCSV();
let itensFaturaAtual = [];
let ultimoIdSincronizadoCSV = null;

function renderizarRegrasCSV() {
  const container = document.getElementById('listaRegrasCSV');
  if (!container) return;

  container.innerHTML = regrasCSV.map((regra, idx) => `
    <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600">
      <strong>"${regra.palavra}"</strong> &rarr; ${regra.categoria}
      <button onclick="removerRegraCSV(${idx})" class="text-rose-500 hover:text-rose-700 font-bold ml-1">&times;</button>
    </span>
  `).join('');
}

function adicionarRegraCSV() {
  const palavraInput = document.getElementById('novaPalavra');
  const catInput = document.getElementById('novaCategoriaRegra');
  const palavra = palavraInput.value.trim().toLowerCase();
  const categoria = catInput.value.trim();

  if (!palavra || !categoria) return;

  regrasCSV.push({ palavra, categoria });
  StorageService.salvarRegrasCSV(regrasCSV);
  palavraInput.value = '';
  catInput.value = '';
  renderizarRegrasCSV();

  if (itensFaturaAtual.length > 0) {
    recategorizarEExibir(false);
  }
}

function removerRegraCSV(index) {
  regrasCSV.splice(index, 1);
  StorageService.salvarRegrasCSV(regrasCSV);
  renderizarRegrasCSV();

  if (itensFaturaAtual.length > 0) {
    recategorizarEExibir(false);
  }
}

function classificarDescricao(titulo) {
  const lower = titulo.toLowerCase();
  for (const regra of regrasCSV) {
    if (lower.includes(regra.palavra)) {
      return regra.categoria;
    }
  }
  return 'Outros Gastos';
}

// Faz split respeitando aspas duplas (ex: 2026-12-06,Uber - NuPay,"39,19")
function splitLinhaCSVComAspas(linha, separador) {
  const resultado = [];
  let atual = '';
  let dentroAspas = false;

  for (let i = 0; i < linha.length; i++) {
    const char = linha[i];
    if (char === '"') {
      dentroAspas = !dentroAspas;
    } else if (char === separador && !dentroAspas) {
      resultado.push(atual.trim());
      atual = '';
    } else {
      atual += char;
    }
  }
  resultado.push(atual.trim());
  return resultado;
}

// Converte strings como "39,19", "- 18,88", "- 1.715,54" ou "39.19" em float
function converterValorMoedaCSV(raw) {
  let limpo = String(raw)
    .replace(/^"|"$/g, '')
    .replace(/R\$/gi, '')
    .replace(/\s+/g, '') // remove espaços (inclusive entre '-' e o número)
    .trim();

  if (limpo.includes(',')) {
    limpo = limpo.replace(/\./g, '').replace(',', '.');
  }
  return parseFloat(limpo);
}

function parseLinhasCSV(texto) {
  const linhas = texto.split(/?
/).map(l => l.trim()).filter(Boolean);
  const itens = [];

  linhas.forEach((linha, idx) => {
    // Ignora cabeçalho padrão (date,title,amount)
    if (idx === 0 && (linha.toLowerCase().includes('amount') || linha.toLowerCase().includes('valor') || linha.toLowerCase().includes('title'))) {
      return;
    }

    const separador = linha.includes(';') ? ';' : ',';
    const colunas = splitLinhaCSVComAspas(linha, separador);

    if (colunas.length >= 3) {
      const data = colunas[0];
      const valorNum = converterValorMoedaCSV(colunas[colunas.length - 1]);
      const titulo = colunas.slice(1, colunas.length - 1).join(' - ');

      if (!isNaN(valorNum) && valorNum !== 0) {
        const isPagamentoFatura = titulo.toLowerCase().includes('pagamento recebido');
        itens.push({
          data,
          titulo,
          valor: valorNum,
          isPagamentoFatura
        });
      }
    }
  });

  return itens;
}

function processarArquivoCSV(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function(e) {
    itensFaturaAtual = parseLinhasCSV(e.target.result);
    recategorizarEExibir(true);
  };
  reader.readAsText(file, 'UTF-8');
  event.target.value = '';
}

function analisarTextoColado() {
  const texto = document.getElementById('textoCSVManual').value;
  itensFaturaAtual = parseLinhasCSV(texto);
  recategorizarEExibir(true);
}

function recategorizarEExibir(sincronizarComPainel = true) {
  const painelResultado = document.getElementById('resultadoRaioX');
  if (itensFaturaAtual.length === 0) {
    alert('Nenhum lançamento válido encontrado no CSV. Verifique o formato (date,title,amount).');
    return;
  }

  painelResultado.classList.remove('hidden');

  let totalLiquidoFatura = 0;
  let totalPagamentosIgnorados = 0;
  let totalEstornosAbatidos = 0;
  const agrupado = {};

  const itensClassificados = itensFaturaAtual.map(item => {
    if (item.isPagamentoFatura) {
      totalPagamentosIgnorados += Math.abs(item.valor);
      return { ...item, grupo: 'Pagamento Fatura Anterior (Ignorado)' };
    }

    const grupo = classificarDescricao(item.titulo);
    totalLiquidoFatura += item.valor;
    if (item.valor < 0) {
      totalEstornosAbatidos += Math.abs(item.valor);
    }

    agrupado[grupo] = (agrupado[grupo] || 0) + item.valor;
    return { ...item, grupo };
  });

  totalLiquidoFatura = Math.round(totalLiquidoFatura * 100) / 100;

  document.getElementById('totalFaturaCSV').textContent = formatarMoeda(totalLiquidoFatura);
  document.getElementById('contadorItensCSV').textContent = `${itensClassificados.length} linhas lidas`;

  const detalhesExtras = [];
  if (totalEstornosAbatidos > 0) {
    detalhesExtras.push(`Estornos abatidos: -${formatarMoeda(totalEstornosAbatidos)}`);
  }
  if (totalPagamentosIgnorados > 0) {
    detalhesExtras.push(`Pgto anterior ignorado: ${formatarMoeda(totalPagamentosIgnorados)}`);
  }
  document.getElementById('infoEstornosPagamentos').textContent = detalhesExtras.join(' • ');

  // Ordena categorias do maior gasto líquido para o menor
  const gruposOrdenados = Object.entries(agrupado)
    .filter(([, val]) => Math.abs(val) > 0.009)
    .sort((a, b) => b[1] - a[1]);

  document.getElementById('resumoCategoriasCSV').innerHTML = gruposOrdenados.map(([grupo, valor]) => {
    const pct = totalLiquidoFatura > 0 ? Math.max(0, Math.round((valor / totalLiquidoFatura) * 100)) : 0;
    return `
      <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-700/40 border border-slate-200 dark:border-slate-700">
        <div class="flex justify-between text-sm font-semibold mb-1">
          <span>${grupo}</span>
          <span>${formatarMoeda(valor)} <span class="text-xs text-slate-400">(${pct}%)</span></span>
        </div>
        <div class="w-full bg-slate-200 dark:bg-slate-600 h-2 rounded-full overflow-hidden">
          <div class="bg-purple-600 h-2 rounded-full" style="width: ${pct}%"></div>
        </div>
      </div>
    `;
  }).join('');

  document.getElementById('tabelaItensCSV').innerHTML = itensClassificados.map(item => {
    const isIgnorado = item.isPagamentoFatura;
    const isEstorno = !isIgnorado && item.valor < 0;
    const rowClass = isIgnorado ? 'opacity-50 bg-slate-100/50 dark:bg-slate-800' : 'hover:bg-slate-50 dark:hover:bg-slate-700/40';
    const valClass = isIgnorado
      ? 'text-slate-400 line-through'
      : isEstorno
        ? 'text-emerald-600 dark:text-emerald-400'
        : 'text-slate-800 dark:text-slate-100';

    return `
      <tr class="${rowClass}">
        <td class="py-2 px-4 text-slate-500 whitespace-nowrap">${item.data}</td>
        <td class="py-2 px-4 font-medium">${item.titulo}</td>
        <td class="py-2 px-4">
          <span class="px-2 py-0.5 rounded-full text-[11px] font-semibold ${isIgnorado ? 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300' : 'bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300'}">
            ${item.grupo}
          </span>
        </td>
        <td class="py-2 px-4 text-right font-bold whitespace-nowrap ${valClass}">${formatarMoeda(item.valor)}</td>
      </tr>
    `;
  }).join('');

  if (sincronizarComPainel && totalLiquidoFatura > 0) {
    contabilizarFaturaNoPainel(totalLiquidoFatura);
  }
}

function contabilizarFaturaNoPainel(valorLiquido) {
  const mesAtual = inputFiltroMes.value;
  const origemCartao = document.getElementById('origemFaturaCSV').value;
  const descricaoPadrao = `Fatura ${origemCartao} (Importada CSV)`;

  // Remove importação anterior do mesmo cartão no mesmo mês para evitar duplicidade ao reimportar
  lancamentos = lancamentos.filter(
    l => !(l.mesInicio === mesAtual && l.origem === origemCartao && l.importadoCSV === true)
  );

  const novoId = Date.now();
  lancamentos.push({
    id: novoId,
    natureza: 'despesa',
    descricao: descricaoPadrao,
    valor: valorLiquido,
    tipoConta: 'Cartões',
    origem: origemCartao,
    mesInicio: mesAtual,
    recorrencia: 'unica',
    qtdParcelas: null,
    mesFim: mesAtual,
    importadoCSV: true
  });

  ultimoIdSincronizadoCSV = novoId;
  StorageService.salvarLancamentos(lancamentos);
  renderizar();

  const banner = document.getElementById('bannerSincronizacaoCSV');
  document.getElementById('textoBannerCSV').textContent =
    `${descricaoPadrao} no valor de ${formatarMoeda(valorLiquido)} lançada no mês ${mesAtual}.`;
  banner.classList.remove('hidden');
}

function desfazerContabilizacaoCSV() {
  if (!ultimoIdSincronizadoCSV) return;
  lancamentos = lancamentos.filter(l => l.id !== ultimoIdSincronizadoCSV);
  ultimoIdSincronizadoCSV = null;
  StorageService.salvarLancamentos(lancamentos);
  renderizar();
  document.getElementById('bannerSincronizacaoCSV').classList.add('hidden');
}
