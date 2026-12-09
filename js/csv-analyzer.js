/**
 * Módulo Integrado de Análise e Importação de Faturas CSV (Nubank / Bancos)
 * - Parser RFC-4180 (suporta valores entre aspas como "39,19" e "- 1.715,54")
 * - Ignora "Pagamento recebido" e abate estornos (ex: pré-autorizações Uber)
 * - Importa os itens diretamente para o mês ativo no Painel Único, permitindo
 *   reclassificar categorias com aprendizado automático e marcar itens de terceiros
 */
let regrasCSV = StorageService.obterRegrasCSV();
let sugestaoRegraPendente = null;

function abrirModalCSV() {
  document.getElementById('modalImportarCSV').classList.remove('hidden');
  document.getElementById('origemFaturaCSV').value = 'Nubank';
}

function fecharModalCSV() {
  document.getElementById('modalImportarCSV').classList.add('hidden');
}

function abrirModalRegras() {
  renderizarRegrasCSV();
  document.getElementById('modalRegrasCSV').classList.remove('hidden');
}

function fecharModalRegras() {
  document.getElementById('modalRegrasCSV').classList.add('hidden');
}

function renderizarRegrasCSV() {
  const container = document.getElementById('listaRegrasCSV');
  if (!container) return;

  container.innerHTML = regrasCSV.map((regra, idx) => `
    <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-700 border border-slate-300 dark:border-slate-600">
      <strong>"${regra.palavra}"</strong> &rarr; ${regra.categoria}
      <button onclick="removerRegraCSV(${idx})" class="text-rose-500 hover:text-rose-700 font-bold ml-1" title="Remover regra">&times;</button>
    </span>
  `).join('');
}

function adicionarRegraCSV() {
  const palavraInput = document.getElementById('novaPalavra');
  const catInput = document.getElementById('novaCategoriaRegra');
  const palavra = palavraInput.value.trim().toLowerCase();
  const categoria = catInput.value.trim();

  if (!palavra || !categoria) return;

  salvarNovaRegraEAplicar(palavra, categoria);
  palavraInput.value = '';
  catInput.value = '';
  renderizarRegrasCSV();
}

function removerRegraCSV(index) {
  regrasCSV.splice(index, 1);
  StorageService.salvarRegrasCSV(regrasCSV);
  renderizarRegrasCSV();
}

function salvarNovaRegraEAplicar(palavra, categoria) {
  const termo = palavra.trim().toLowerCase();
  if (!termo || !categoria) return;

  const existente = regrasCSV.find(r => r.palavra === termo);
  if (existente) {
    existente.categoria = categoria;
  } else {
    regrasCSV.push({ palavra: termo, categoria });
  }
  StorageService.salvarRegrasCSV(regrasCSV);

  // Reclassifica itens importados do mês atual que correspondam ao termo
  const mesAtual = inputFiltroMes.value;
  lancamentos.forEach(item => {
    if (item.importadoCSV && item.mesInicio === mesAtual && item.descricao.toLowerCase().includes(termo)) {
      item.categoria = categoria;
    }
  });
  StorageService.salvarLancamentos(lancamentos);
  fecharSugestaoRegra();
  renderizar();
}

function aceitarSugestaoRegra() {
  if (!sugestaoRegraPendente) return;
  salvarNovaRegraEAplicar(sugestaoRegraPendente.palavra, sugestaoRegraPendente.categoria);
}

function fecharSugestaoRegra() {
  sugestaoRegraPendente = null;
  const banner = document.getElementById('bannerSugestaoRegra');
  if (banner) banner.classList.add('hidden');
}

function classificarDescricaoCSV(titulo) {
  const lower = titulo.toLowerCase();
  for (const regra of regrasCSV) {
    if (lower.includes(regra.palavra)) {
      return regra.categoria;
    }
  }
  return 'Outros Gastos';
}

// Extrai uma palavra-chave limpa da descrição para sugerir regra automática
function extrairPalavraChaveSugerida(descricao) {
  const limpo = descricao
    .toLowerCase()
    .replace(/^(pg \*|mp \*|uber \*|ifood \*|pag\*|mercadopago\*)/i, '')
    .replace(/\s*-\s*parcela\s*\d+\/\d+/i, '')
    .replace(/[^a-záéíóúãõâêîôûç0-9\s]/gi, ' ')
    .trim();

  const palavras = limpo.split(/\s+/).filter(p => p.length >= 3);
  return palavras.slice(0, 2).join(' ') || limpo;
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
    .replace(/\s+/g, '')
    .trim();

  if (limpo.includes(',')) {
    limpo = limpo.replace(/\./g, '').replace(',', '.');
  }
  return parseFloat(limpo);
}

function parseLinhasCSV(texto) {
  const linhas = texto.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  const itens = [];

  linhas.forEach((linha, idx) => {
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
    importarItensCSVParaMes(parseLinhasCSV(e.target.result));
  };
  reader.readAsText(file, 'UTF-8');
  event.target.value = '';
}

function analisarTextoColado() {
  const texto = document.getElementById('textoCSVManual').value;
  importarItensCSVParaMes(parseLinhasCSV(texto));
}

function importarItensCSVParaMes(itensBrutos) {
  if (!itensBrutos || itensBrutos.length === 0) {
    alert('Nenhum lançamento válido encontrado no CSV. Verifique o formato (date,title,amount).');
    return;
  }

  const mesAtual = inputFiltroMes.value;
  const origemCartao = document.getElementById('origemFaturaCSV').value;
  const modoImportacao = document.getElementById('modoImportacaoCSV').value;

  // Se modo = substituir, remove importações anteriores deste cartão neste mês
  if (modoImportacao === 'substituir') {
    lancamentos = lancamentos.filter(
      l => !(l.mesInicio === mesAtual && l.origem === origemCartao && l.importadoCSV === true)
    );
  }

  let totalLiquido = 0;
  let totalEstornos = 0;
  let qtdIgnorados = 0;
  let qtdImportados = 0;
  const baseId = Date.now();

  itensBrutos.forEach((item, idx) => {
    if (item.isPagamentoFatura) {
      qtdIgnorados++;
      return;
    }

    const categoria = classificarDescricaoCSV(item.titulo);
    totalLiquido += item.valor;
    if (item.valor < 0) {
      totalEstornos += Math.abs(item.valor);
    }

    lancamentos.push({
      id: baseId + idx + 1,
      natureza: 'despesa',
      descricao: item.titulo,
      valor: item.valor,
      tipoConta: 'Cartões',
      categoria,
      origem: origemCartao,
      mesInicio: mesAtual,
      recorrencia: 'unica',
      qtdParcelas: null,
      mesFim: mesAtual,
      importadoCSV: true,
      dataCompra: item.data,
      terceiroNoCartao: false,
      pagamentosPorMes: {}
    });
    qtdImportados++;
  });

  totalLiquido = Math.round(totalLiquido * 100) / 100;
  StorageService.salvarLancamentos(lancamentos);

  // Expande automaticamente o Raio-X e fecha o modal
  expandirItensCSVTabela = true;
  fecharModalCSV();
  document.getElementById('textoCSVManual').value = '';
  renderizar();

  // Exibe feedback no topo do painel
  const banner = document.getElementById('bannerFeedbackImportacao');
  const detalhes = [];
  detalhes.push(`${qtdImportados} itens importados para ${origemCartao} (${formatarMoeda(totalLiquido)} líquido)`);
  if (totalEstornos > 0) detalhes.push(`estornos abatidos: -${formatarMoeda(totalEstornos)}`);
  if (qtdIgnorados > 0) detalhes.push(`${qtdIgnorados} pgto(s) anterior(es) ignorado(s)`);

  document.getElementById('textoBannerImportacao').textContent = detalhes.join(' • ');
  banner.classList.remove('hidden');
}

function removerFaturaCSVDoMes(origemCartao) {
  const mesAtual = inputFiltroMes.value;
  if (!confirm(`Remover todos os itens importados via CSV de "${origemCartao}" no mês ${mesAtual}?`)) return;

  lancamentos = lancamentos.filter(
    l => !(l.mesInicio === mesAtual && l.origem === origemCartao && l.importadoCSV === true)
  );
  StorageService.salvarLancamentos(lancamentos);
  document.getElementById('bannerFeedbackImportacao').classList.add('hidden');
  renderizar();
}
