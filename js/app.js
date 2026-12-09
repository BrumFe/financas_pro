/**
 * Lógica Principal do FinançasPro (v0.4.0 - Tela Única Consolidada)
 * - Dashboard unificado: Resumo Executivo + Blocos por Conta + Raio-X por Categoria + Tabela Unificada
 * - Controle mensal de contas fixas/parceladas ("Pendente" vs "Pago" com ajuste de valor real no mês)
 * - Edição inline de categoria com aprendizado automático de regras CSV
 * - Marcação item a item de gastos de terceiros dentro da fatura do cartão
 */
let lancamentos = StorageService.obterLancamentos();
let chartTipos = null;
let chartBalanco = null;

// Estados de filtro e visualização da tela única
let filtroRapidoAtivo = 'todos'; // 'todos' | 'pendentes' | 'fixas_parcelas' | 'csv' | 'terceiros'
let filtroCategoriaAtiva = null;
let expandirItensCSVTabela = false;
let idItemModalPagamento = null;

const inputFiltroMes = document.getElementById('filtroMes');
inputFiltroMes.value = StorageService.obterUltimoMes();

function formatarMoeda(valor) {
  return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function mesParaIndice(ym) {
  const [ano, mes] = ym.split('-').map(Number);
  return ano * 12 + (mes - 1);
}

function indiceParaMes(idx) {
  const ano = Math.floor(idx / 12);
  const mes = (idx % 12) + 1;
  return `${ano}-${String(mes).padStart(2, '0')}`;
}

function somarMeses(ym, qtd) {
  return indiceParaMes(mesParaIndice(ym) + qtd);
}

// Retorna o valor efetivo e o status de pagamento de um lançamento no mês selecionado
function obterStatusNoMes(item, mesAlvo) {
  const reg = (item.pagamentosPorMes && item.pagamentosPorMes[mesAlvo]) || null;
  const pago = reg ? Boolean(reg.pago) : false;
  const valorEfetivo = (reg && typeof reg.valorPago === 'number' && !isNaN(reg.valorPago))
    ? reg.valorPago
    : item.valor;
  return { pago, valorEfetivo };
}

function aoMudarNatureza() {
  const natureza = document.getElementById('natureza').value;
  const tipoConta = document.getElementById('tipoConta');
  const categoriaSelect = document.getElementById('categoriaLancamento');
  const origem = document.getElementById('origem');

  if (natureza === 'receita') {
    tipoConta.disabled = true;
    categoriaSelect.value = 'Salário & Entradas';
    categoriaSelect.disabled = true;
    origem.value = 'Débito / Pix';
  } else if (natureza === 'terceiro_no_meu_cartao') {
    tipoConta.value = 'Cartões';
    tipoConta.disabled = true;
    categoriaSelect.value = 'Terceiros';
    categoriaSelect.disabled = true;
    origem.value = 'Nubank';
  } else {
    tipoConta.disabled = false;
    categoriaSelect.disabled = false;
    aoMudarTipoConta();
  }
}

function aoMudarTipoConta() {
  const tipoConta = document.getElementById('tipoConta').value;
  const categoriaSelect = document.getElementById('categoriaLancamento');
  if (tipoConta === 'Casa & Apê') categoriaSelect.value = 'Casa & Contas Fixas';
  else if (tipoConta === 'Empréstimos') categoriaSelect.value = 'Empréstimos & Crédito';
  else if (tipoConta === 'Terceiros') categoriaSelect.value = 'Terceiros';
  else categoriaSelect.value = 'Outros Gastos';
}

function aoMudarRecorrencia() {
  const rec = document.getElementById('recorrencia').value;
  const box = document.getElementById('boxParcelas');
  if (rec === 'parcelada') {
    box.classList.remove('hidden');
  } else {
    box.classList.add('hidden');
  }
}

document.getElementById('formLancamento').addEventListener('submit', function(e) {
  e.preventDefault();
  const mesAtual = inputFiltroMes.value;
  const natureza = document.getElementById('natureza').value;
  const recorrencia = document.getElementById('recorrencia').value;
  const qtdParcelas = recorrencia === 'parcelada' ? parseInt(document.getElementById('qtdParcelas').value, 10) : null;
  const valorNum = parseFloat(document.getElementById('valor').value);
  const diaVencRaw = document.getElementById('diaVencimento').value;
  const diaVencimento = diaVencRaw ? parseInt(diaVencRaw, 10) : null;
  const jaPago = document.getElementById('jaPagoNoMes').checked;

  let mesFim = null;
  if (recorrencia === 'unica') {
    mesFim = mesAtual;
  } else if (recorrencia === 'parcelada' && qtdParcelas) {
    mesFim = somarMeses(mesAtual, qtdParcelas - 1);
  }

  const pagamentosPorMes = {};
  if (jaPago) {
    pagamentosPorMes[mesAtual] = { pago: true, valorPago: valorNum };
  }

  const novoItem = {
    id: Date.now(),
    natureza,
    descricao: document.getElementById('descricao').value.trim(),
    valor: valorNum,
    tipoConta: natureza === 'receita' ? 'Receita' : document.getElementById('tipoConta').value,
    categoria: natureza === 'receita' ? 'Salário & Entradas' : document.getElementById('categoriaLancamento').value,
    origem: document.getElementById('origem').value,
    mesInicio: mesAtual,
    recorrencia,
    qtdParcelas,
    mesFim,
    diaVencimento,
    pagamentosPorMes
  };

  lancamentos.push(novoItem);
  StorageService.salvarLancamentos(lancamentos);

  document.getElementById('descricao').value = '';
  document.getElementById('valor').value = '';
  document.getElementById('diaVencimento').value = '';
  document.getElementById('jaPagoNoMes').checked = false;
  renderizar();
});

// Abre modal para marcar como PAGO confirmando o valor real do mês (ex: luz/água variável)
function abrirModalPagamento(id) {
  const mesAtual = inputFiltroMes.value;
  const item = lancamentos.find(l => l.id === id);
  if (!item) return;

  const { pago, valorEfetivo } = obterStatusNoMes(item, mesAtual);
  idItemModalPagamento = id;

  document.getElementById('tituloModalPagamento').textContent = item.descricao;
  document.getElementById('subtituloModalPagamento').textContent =
    `Mês ${mesAtual} • Valor base previsto: ${formatarMoeda(item.valor)}`;
  document.getElementById('inputValorRealPagamento').value = valorEfetivo.toFixed(2);

  const btnReabrir = document.getElementById('btnMarcarPendenteModal');
  if (pago) {
    btnReabrir.classList.remove('hidden');
  } else {
    btnReabrir.classList.add('hidden');
  }

  document.getElementById('modalConfirmarPagamento').classList.remove('hidden');
}

function fecharModalPagamento() {
  idItemModalPagamento = null;
  document.getElementById('modalConfirmarPagamento').classList.add('hidden');
}

function confirmarPagamentoMes() {
  if (!idItemModalPagamento) return;
  const mesAtual = inputFiltroMes.value;
  const item = lancamentos.find(l => l.id === idItemModalPagamento);
  if (!item) return;

  const valorInformado = parseFloat(document.getElementById('inputValorRealPagamento').value);
  const valorFinal = !isNaN(valorInformado) && valorInformado > 0 ? valorInformado : item.valor;

  if (!item.pagamentosPorMes) item.pagamentosPorMes = {};
  item.pagamentosPorMes[mesAtual] = {
    pago: true,
    valorPago: Math.round(valorFinal * 100) / 100
  };

  StorageService.salvarLancamentos(lancamentos);
  fecharModalPagamento();
  renderizar();
}

function reabrirComoPendenteMes() {
  if (!idItemModalPagamento) return;
  const mesAtual = inputFiltroMes.value;
  const item = lancamentos.find(l => l.id === idItemModalPagamento);
  if (!item) return;

  if (item.pagamentosPorMes && item.pagamentosPorMes[mesAtual]) {
    delete item.pagamentosPorMes[mesAtual];
  }

  StorageService.salvarLancamentos(lancamentos);
  fecharModalPagamento();
  renderizar();
}

// Alterna status pago/pendente para todo o bloco de uma fatura CSV de um cartão no mês
function alternarPagamentoBlocoCSV(origemCartao, marcarComoPago) {
  const mesAtual = inputFiltroMes.value;
  lancamentos.forEach(item => {
    if (item.importadoCSV && item.mesInicio === mesAtual && item.origem === origemCartao) {
      if (!item.pagamentosPorMes) item.pagamentosPorMes = {};
      if (marcarComoPago) {
        item.pagamentosPorMes[mesAtual] = { pago: true, valorPago: item.valor };
      } else {
        delete item.pagamentosPorMes[mesAtual];
      }
    }
  });
  StorageService.salvarLancamentos(lancamentos);
  renderizar();
}

// Marca/desmarca um item específico da fatura CSV como gasto de terceiro
function alternarTerceiroItemCSV(id) {
  const item = lancamentos.find(l => l.id === id);
  if (!item) return;

  item.terceiroNoCartao = !item.terceiroNoCartao;
  if (item.terceiroNoCartao) {
    item.categoriaAnterior = item.categoria;
    item.categoria = 'Terceiros';
  } else {
    item.categoria = item.categoriaAnterior || classificarDescricaoCSV(item.descricao);
  }

  StorageService.salvarLancamentos(lancamentos);
  renderizar();
}

// Altera categoria direto na linha e oferece salvar regra automática para futuras faturas
function alterarCategoriaItem(id, novaCategoria) {
  const item = lancamentos.find(l => l.id === id);
  if (!item) return;

  item.categoria = novaCategoria;
  if (novaCategoria === 'Terceiros' && item.importadoCSV) {
    item.terceiroNoCartao = true;
  } else if (item.importadoCSV && item.terceiroNoCartao && novaCategoria !== 'Terceiros') {
    item.terceiroNoCartao = false;
  }

  StorageService.salvarLancamentos(lancamentos);
  renderizar();

  // Sugere regra automática se for item de fatura CSV
  if (item.importadoCSV && novaCategoria !== 'Outros Gastos' && novaCategoria !== 'Terceiros') {
    const palavra = extrairPalavraChaveSugerida(item.descricao);
    if (palavra) {
      sugestaoRegraPendente = { palavra, categoria: novaCategoria };
      const banner = document.getElementById('bannerSugestaoRegra');
      document.getElementById('textoSugestaoRegra').textContent =
        `Deseja classificar automaticamente lançamentos com "${palavra}" como "${novaCategoria}"?`;
      banner.classList.remove('hidden');
    }
  }
}

function encerrarRecorrenciaNesteMes(id) {
  const mesAtual = inputFiltroMes.value;
  const item = lancamentos.find(l => l.id === id);
  if (!item) return;

  if (!confirm(`Deseja encerrar "${item.descricao}" a partir de ${mesAtual} (mantendo nos meses anteriores)?`)) return;

  if (item.mesInicio === mesAtual) {
    lancamentos = lancamentos.filter(l => l.id !== id);
  } else {
    item.mesFim = somarMeses(mesAtual, -1);
  }

  StorageService.salvarLancamentos(lancamentos);
  renderizar();
}

function excluirLancamentoTotal(id) {
  if (!confirm('Excluir este lançamento completamente?')) return;
  lancamentos = lancamentos.filter(l => l.id !== id);
  StorageService.salvarLancamentos(lancamentos);
  renderizar();
}

function carregarExemploJaneiro() {
  if (!confirm('Carregar os dados iniciais de exemplo para Janeiro/2027?')) return;
  lancamentos = StorageService.obterDadosExemplo();
  StorageService.salvarLancamentos(lancamentos);
  inputFiltroMes.value = '2027-01';
  StorageService.salvarUltimoMes('2027-01');
  renderizar();
}

function definirFiltroRapido(filtro) {
  filtroRapidoAtivo = filtro;
  renderizar();
}

function alternarFiltroCategoria(cat) {
  filtroCategoriaAtiva = (filtroCategoriaAtiva === cat) ? null : cat;
  renderizar();
}

function alternarExpansaoCSV() {
  expandirItensCSVTabela = !expandirItensCSVTabela;
  renderizar();
}

function obterItensDoMes(mesAlvo) {
  const idxAlvo = mesParaIndice(mesAlvo);

  return lancamentos
    .filter(item => {
      const idxInicio = mesParaIndice(item.mesInicio);
      const idxFim = item.mesFim ? mesParaIndice(item.mesFim) : Infinity;
      return idxAlvo >= idxInicio && idxAlvo <= idxFim;
    })
    .map(item => {
      const parcelaAtual = (idxAlvo - mesParaIndice(item.mesInicio)) + 1;
      const { pago, valorEfetivo } = obterStatusNoMes(item, mesAlvo);
      return { ...item, parcelaAtual, pagoNoMes: pago, valorNoMes: valorEfetivo };
    });
}

function renderizar() {
  const mesSelecionado = inputFiltroMes.value;
  StorageService.salvarUltimoMes(mesSelecionado);

  const filtroBloco = document.getElementById('filtroBloco').value;
  const ativos = obterItensDoMes(mesSelecionado);

  let totalReceitas = 0;
  let totalCartoesBruto = 0;
  let abatimentoTerceirosCartao = 0;
  let totalEmprestimos = 0;
  let totalCasa = 0;
  let terceirosAPagar = 0;

  let totalFaltaPagar = 0;
  let totalJaPago = 0;
  let qtdPendentes = 0;

  let qtdCartoes = 0;
  let qtdEmprestimos = 0;
  let qtdCasa = 0;
  let qtdTerceiros = 0;

  // Mapa para o Raio-X por Categoria de Consumo
  const mapaCategorias = {};

  ativos.forEach(item => {
    const val = item.valorNoMes;

    if (item.natureza === 'receita') {
      totalReceitas += val;
      return;
    }

    // Contabiliza status Pago vs Falta Pagar (para todas as saídas)
    if (item.pagoNoMes) {
      totalJaPago += Math.max(0, val);
    } else {
      totalFaltaPagar += Math.max(0, val);
      if (val > 0) qtdPendentes++;
    }

    // Se for terceiro usando meu cartão (manual ou marcado na fatura CSV)
    if (item.natureza === 'terceiro_no_meu_cartao' || item.terceiroNoCartao) {
      if (item.terceiroNoCartao) {
        totalCartoesBruto += val;
      }
      abatimentoTerceirosCartao += val;
      qtdTerceiros++;
      return;
    }

    // Soma por bloco de conta
    if (item.tipoConta === 'Cartões') {
      totalCartoesBruto += val;
      qtdCartoes++;
    } else if (item.tipoConta === 'Empréstimos') {
      totalEmprestimos += val;
      qtdEmprestimos++;
    } else if (item.tipoConta === 'Casa & Apê') {
      totalCasa += val;
      qtdCasa++;
    } else if (item.tipoConta === 'Terceiros') {
      terceirosAPagar += val;
      qtdTerceiros++;
    }

    // Soma no Raio-X por Categoria de Consumo (apenas gastos próprios reais)
    const cat = item.categoria || 'Outros Gastos';
    if (!mapaCategorias[cat]) {
      mapaCategorias[cat] = { total: 0, qtd: 0 };
    }
    mapaCategorias[cat].total += val;
    mapaCategorias[cat].qtd += 1;
  });

  const totalCartoesLiquido = Math.max(0, totalCartoesBruto - abatimentoTerceirosCartao);
  const custoRealMes = totalCartoesLiquido + totalEmprestimos + totalCasa + terceirosAPagar;
  const sobraReal = totalReceitas - custoRealMes;
  const saldoTerceirosLiquido = terceirosAPagar - abatimentoTerceirosCartao;

  // Atualiza Cards Executivos do Topo
  document.getElementById('cardReceitas').textContent = formatarMoeda(totalReceitas);
  document.getElementById('cardDespesas').textContent = formatarMoeda(custoRealMes);
  document.getElementById('subtextoAbatimento').textContent = abatimentoTerceirosCartao > 0
    ? `Já abatido ${formatarMoeda(abatimentoTerceirosCartao)} de terceiros`
    : 'Líquido após reembolsos';

  const elSobra = document.getElementById('cardSobra');
  elSobra.textContent = formatarMoeda(sobraReal);
  elSobra.className = `text-2xl font-bold mt-1 ${sobraReal >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`;

  // Card 4: Falta Pagar no Mês + Comprometimento
  document.getElementById('cardFaltaPagar').textContent = formatarMoeda(totalFaltaPagar);
  document.getElementById('subtextoFaltaPagar').textContent = `${qtdPendentes} pendente(s) • Pago: ${formatarMoeda(totalJaPago)}`;

  const pct = totalReceitas > 0 ? Math.min(100, Math.round((custoRealMes / totalReceitas) * 100)) : (custoRealMes > 0 ? 100 : 0);
  document.getElementById('percentualGasto').textContent = `${pct}% da renda`;
  const barra = document.getElementById('barraProgresso');
  barra.style.width = `${pct}%`;
  barra.className = `h-2 rounded-full transition-all duration-300 ${pct > 90 ? 'bg-rose-600' : pct > 75 ? 'bg-amber-500' : 'bg-indigo-600'}`;

  // Atualiza os 4 Blocos por Origem
  document.getElementById('totalCartoes').textContent = formatarMoeda(totalCartoesLiquido);
  document.getElementById('qtdCartoes').textContent = `${qtdCartoes} itens`;
  document.getElementById('detalheCartoes').textContent = abatimentoTerceirosCartao > 0
    ? `Bruto: ${formatarMoeda(totalCartoesBruto)} (-${formatarMoeda(abatimentoTerceirosCartao)})`
    : 'Nubank, Santander e outros';

  document.getElementById('totalEmprestimos').textContent = formatarMoeda(totalEmprestimos);
  document.getElementById('qtdEmprestimos').textContent = `${qtdEmprestimos} itens`;

  document.getElementById('totalCasa').textContent = formatarMoeda(totalCasa);
  document.getElementById('qtdCasa').textContent = `${qtdCasa} itens`;

  document.getElementById('totalTerceiros').textContent = formatarMoeda(saldoTerceirosLiquido);
  document.getElementById('qtdTerceiros').textContent = `${qtdTerceiros} itens`;
  document.getElementById('detalheTerceiros').textContent = `Pagar: ${formatarMoeda(terceirosAPagar)} | Abater: ${formatarMoeda(abatimentoTerceirosCartao)}`;

  // Renderiza Camada 2: Raio-X por Categoria de Consumo na tela principal
  renderizarRaioXCategorias(mapaCategorias, custoRealMes);

  // Atualiza estado visual dos filtros rápidos
  atualizarBotoesFiltroRapido();

  // Renderiza Camada 3: Tabela Unificada
  renderizarTabelaUnificada(ativos, filtroBloco);

  atualizarGraficos({
    cartoes: totalCartoesLiquido,
    emprestimos: totalEmprestimos,
    casa: totalCasa,
    terceiros: terceirosAPagar,
    receitas: totalReceitas,
    despesas: custoRealMes,
    sobra: sobraReal
  });
}

function renderizarRaioXCategorias(mapaCategorias, custoRealMes) {
  const container = document.getElementById('gridRaioXCategorias');
  const chipFiltro = document.getElementById('chipFiltroCategoriaAtiva');

  if (filtroCategoriaAtiva) {
    chipFiltro.classList.remove('hidden');
    document.getElementById('nomeFiltroCategoriaAtiva').textContent = filtroCategoriaAtiva;
  } else {
    chipFiltro.classList.add('hidden');
  }

  const categoriasOrdenadas = Object.entries(mapaCategorias)
    .filter(([, info]) => Math.abs(info.total) > 0.009)
    .sort((a, b) => b[1].total - a[1].total);

  if (categoriasOrdenadas.length === 0) {
    container.innerHTML = `
      <div class="col-span-full py-6 text-center text-xs text-slate-400 border border-dashed border-slate-300 dark:border-slate-700 rounded-xl">
        Importe uma fatura <strong>.CSV</strong> ou adicione gastos para visualizar a divisão por categoria de consumo aqui.
      </div>
    `;
    return;
  }

  container.innerHTML = categoriasOrdenadas.map(([cat, info]) => {
    const pct = custoRealMes > 0 ? Math.max(0, Math.round((info.total / custoRealMes) * 100)) : 0;
    const isSelected = filtroCategoriaAtiva === cat;
    const borderClass = isSelected
      ? 'border-indigo-600 ring-2 ring-indigo-500/30 bg-indigo-50/60 dark:bg-indigo-900/20'
      : 'border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-700/30 hover:border-indigo-400';

    return `
      <button onclick="alternarFiltroCategoria('${cat.replace(/'/g, "\'")}')" class="text-left p-3.5 rounded-xl border ${borderClass} transition">
        <div class="flex justify-between items-start gap-2">
          <span class="text-xs font-bold text-slate-700 dark:text-slate-200 line-clamp-1">${cat}</span>
          <span class="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 shrink-0">${pct}%</span>
        </div>
        <p class="text-base font-bold mt-1 text-slate-900 dark:text-white">${formatarMoeda(info.total)}</p>
        <div class="w-full bg-slate-200 dark:bg-slate-600 h-1.5 rounded-full overflow-hidden mt-2">
          <div class="bg-indigo-600 h-1.5 rounded-full" style="width: ${pct}%"></div>
        </div>
        <p class="text-[11px] text-slate-400 mt-1.5">${info.qtd} lançamento(s) • clique para filtrar</p>
      </button>
    `;
  }).join('');
}

function atualizarBotoesFiltroRapido() {
  const filtros = ['todos', 'pendentes', 'fixas_parcelas', 'csv', 'terceiros'];
  filtros.forEach(f => {
    const btn = document.getElementById(`btnFiltro_${f}`);
    if (!btn) return;
    if (filtroRapidoAtivo === f) {
      btn.className = 'px-3 py-1.5 text-xs font-semibold rounded-lg bg-indigo-600 text-white shadow-sm transition';
    } else {
      btn.className = 'px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 transition';
    }
  });
}

function renderizarTabelaUnificada(ativos, filtroBloco) {
  const tbody = document.getElementById('tabelaCorpo');
  const btnExpandir = document.getElementById('btnToggleExpandirCSV');

  // Aplica filtros
  let filtrados = ativos.filter(item => {
    if (filtroBloco !== 'Todos') {
      if (filtroBloco === 'Terceiros') {
        if (!(item.tipoConta === 'Terceiros' || item.natureza === 'terceiro_no_meu_cartao' || item.terceiroNoCartao)) return false;
      } else if (item.tipoConta !== filtroBloco) {
        return false;
      }
    }

    if (filtroCategoriaAtiva && item.categoria !== filtroCategoriaAtiva) {
      return false;
    }

    if (filtroRapidoAtivo === 'pendentes') {
      if (item.natureza === 'receita' || item.pagoNoMes) return false;
    } else if (filtroRapidoAtivo === 'fixas_parcelas') {
      if (item.recorrencia === 'unica') return false;
    } else if (filtroRapidoAtivo === 'csv') {
      if (!item.importadoCSV) return false;
    } else if (filtroRapidoAtivo === 'terceiros') {
      if (!(item.tipoConta === 'Terceiros' || item.natureza === 'terceiro_no_meu_cartao' || item.terceiroNoCartao)) return false;
    }

    return true;
  });

  const itensCSVFiltrados = filtrados.filter(i => i.importadoCSV);
  const outrosItens = filtrados.filter(i => !i.importadoCSV);

  if (itensCSVFiltrados.length > 0) {
    btnExpandir.classList.remove('hidden');
    btnExpandir.textContent = expandirItensCSVTabela
      ? `Recolher fatura CSV (${itensCSVFiltrados.length} itens)`
      : `Expandir fatura CSV (${itensCSVFiltrados.length} itens)`;
  } else {
    btnExpandir.classList.add('hidden');
  }

  if (filtrados.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" class="py-8 text-center text-slate-400">Nenhum lançamento encontrado para os filtros selecionados.</td></tr>`;
    return;
  }

  const linhasHTML = [];

  // 1. Renderiza lançamentos manuais / fixos / parcelados / receitas
  outrosItens.forEach(item => {
    linhasHTML.push(gerarLinhaTabelaHTML(item));
  });

  // 2. Renderiza itens CSV (agrupados por cartão OU expandidos linha a linha)
  if (itensCSVFiltrados.length > 0) {
    const deveExpandir = expandirItensCSVTabela || filtroRapidoAtivo === 'csv' || Boolean(filtroCategoriaAtiva);

    if (!deveExpandir) {
      // Agrupa por cartão (ex: Nubank, Santander)
      const porCartao = {};
      itensCSVFiltrados.forEach(i => {
        if (!porCartao[i.origem]) porCartao[i.origem] = [];
        porCartao[i.origem].push(i);
      });

      Object.entries(porCartao).forEach(([cartao, listaCartao]) => {
        const somaBruta = listaCartao.reduce((acc, x) => acc + x.valorNoMes, 0);
        const somaTerceiros = listaCartao.filter(x => x.terceiroNoCartao).reduce((acc, x) => acc + x.valorNoMes, 0);
        const somaLiquida = somaBruta - somaTerceiros;
        const todosPagos = listaCartao.every(x => x.pagoNoMes);

        linhasHTML.push(`
          <tr class="bg-purple-50/50 dark:bg-purple-900/10 hover:bg-purple-50 dark:hover:bg-purple-900/20 transition">
            <td class="py-3 px-4">
              <button onclick="alternarPagamentoBlocoCSV('${cartao}', ${!todosPagos})" class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${todosPagos ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300' : 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300'}">
                ${todosPagos ? '✓ Pago' : '⏳ Pendente'}
              </button>
            </td>
            <td class="py-3 px-4 font-semibold">
              Fatura ${cartao} (CSV Importado)
              <span class="block text-[11px] font-normal text-slate-500 dark:text-slate-400">
                ${listaCartao.length} compras • <button onclick="alternarExpansaoCSV()" class="text-purple-600 dark:text-purple-400 underline font-medium">ver detalhamento</button>
                ${somaTerceiros > 0 ? `• abatido ${formatarMoeda(somaTerceiros)} de terceiros` : ''}
              </span>
            </td>
            <td class="py-3 px-4"><span class="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300">Múltiplas Categorias</span></td>
            <td class="py-3 px-4 text-slate-500 dark:text-slate-400">${cartao}</td>
            <td class="py-3 px-4 text-xs font-medium text-purple-600 dark:text-purple-400">Fatura CSV</td>
            <td class="py-3 px-4 text-right font-bold text-rose-600 dark:text-rose-400">- ${formatarMoeda(somaLiquida)}</td>
            <td class="py-3 px-4 text-center whitespace-nowrap">
              <button onclick="removerFaturaCSVDoMes('${cartao}')" class="text-rose-600 dark:text-rose-400 hover:underline text-xs font-semibold">Limpar CSV</button>
            </td>
          </tr>
        `);
      });
    } else {
      itensCSVFiltrados.forEach(item => {
        linhasHTML.push(gerarLinhaTabelaHTML(item));
      });
    }
  }

  tbody.innerHTML = linhasHTML.join('');
}

function gerarLinhaTabelaHTML(item) {
  let textoFreq = item.importadoCSV ? `CSV (${item.dataCompra || ''})` : 'Única';
  if (item.recorrencia === 'parcelada') {
    textoFreq = `Parcela ${item.parcelaAtual}/${item.qtdParcelas}`;
  } else if (item.recorrencia === 'fixa') {
    textoFreq = 'Fixa mensal';
  }
  if (item.diaVencimento) {
    textoFreq += ` • dia ${String(item.diaVencimento).padStart(2, '0')}`;
  }

  const isEntradaOuAbatimento = item.natureza === 'receita' || item.natureza === 'terceiro_no_meu_cartao' || item.terceiroNoCartao;
  const isEstornoCSV = item.importadoCSV && item.valorNoMes < 0;
  const corValor = (isEntradaOuAbatimento || isEstornoCSV)
    ? 'text-emerald-600 dark:text-emerald-400'
    : 'text-rose-600 dark:text-rose-400';

  const sinal = isEntradaOuAbatimento ? '+' : (item.valorNoMes < 0 ? '+' : '-');
  const valorAbs = Math.abs(item.valorNoMes);
  const valorFoiAjustado = Math.abs(item.valorNoMes - item.valor) > 0.009;

  // Options de categoria inline
  const todasCategorias = Array.from(new Set([...StorageService.CATEGORIAS_PADRAO, item.categoria]));
  const optionsCat = todasCategorias.map(cat =>
    `<option value="${cat}" ${item.categoria === cat ? 'selected' : ''}>${cat}</option>`
  ).join('');

  const statusBtn = item.natureza === 'receita'
    ? `<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">Recebido</span>`
    : `<button onclick="abrirModalPagamento(${item.id})" title="Clique para marcar como Pago ou ajustar o valor real deste mês" class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold transition ${item.pagoNoMes ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300' : 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300 hover:ring-2 hover:ring-amber-400'}">
        ${item.pagoNoMes ? '✓ Pago' : '⏳ Pendente'}
      </button>`;

  return `
    <tr class="hover:bg-slate-50 dark:hover:bg-slate-700/40 transition ${item.terceiroNoCartao ? 'bg-teal-50/40 dark:bg-teal-900/10' : ''}">
      <td class="py-2.5 px-4 whitespace-nowrap">${statusBtn}</td>
      <td class="py-2.5 px-4 font-medium">
        ${item.descricao}
        ${item.terceiroNoCartao ? '<span class="ml-1.5 px-1.5 py-0.5 text-[10px] font-bold rounded bg-teal-100 text-teal-800 dark:bg-teal-900 dark:text-teal-200">Terceiro (Abate)</span>' : ''}
        ${valorFoiAjustado ? `<span class="block text-[10px] text-slate-400">Previsto: ${formatarMoeda(item.valor)}</span>` : ''}
      </td>
      <td class="py-2.5 px-4">
        ${item.natureza === 'receita'
          ? '<span class="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">Salário & Entradas</span>'
          : `<select onchange="alterarCategoriaItem(${item.id}, this.value)" class="px-2 py-1 text-xs rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 font-medium focus:outline-none focus:ring-1 focus:ring-indigo-500">${optionsCat}</select>`
        }
      </td>
      <td class="py-2.5 px-4 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">${item.origem}</td>
      <td class="py-2.5 px-4 text-xs font-medium text-indigo-600 dark:text-indigo-400 whitespace-nowrap">${textoFreq}</td>
      <td class="py-2.5 px-4 text-right font-bold ${corValor} whitespace-nowrap">${sinal} ${formatarMoeda(valorAbs)}</td>
      <td class="py-2.5 px-4 text-center whitespace-nowrap space-x-2">
        ${item.importadoCSV ? `<button onclick="alternarTerceiroItemCSV(${item.id})" class="text-teal-600 dark:text-teal-400 hover:underline text-xs font-semibold" title="Marcar ou desmarcar como compra de terceiro">${item.terceiroNoCartao ? 'Meu gasto' : 'É de terceiro'}</button>` : ''}
        ${item.recorrencia !== 'unica' ? `<button onclick="encerrarRecorrenciaNesteMes(${item.id})" class="text-amber-600 dark:text-amber-400 hover:underline text-xs font-semibold">Encerrar</button>` : ''}
        <button onclick="excluirLancamentoTotal(${item.id})" class="text-rose-600 dark:text-rose-400 hover:underline text-xs font-semibold">Excluir</button>
      </td>
    </tr>
  `;
}

function atualizarGraficos(dados) {
  const isDark = document.documentElement.classList.contains('dark');
  const corTexto = isDark ? '#cbd5e1' : '#475569';

  const ctxTipos = document.getElementById('graficoTipos').getContext('2d');
  if (chartTipos) chartTipos.destroy();

  chartTipos = new Chart(ctxTipos, {
    type: 'doughnut',
    data: {
      labels: ['Cartões', 'Empréstimos', 'Casa & Apê', 'Terceiros'],
      datasets: [{
        data: [dados.cartoes, dados.emprestimos, dados.casa, dados.terceiros],
        backgroundColor: ['#9333ea', '#f59e0b', '#0284c7', '#0d9488'],
        borderWidth: 0
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: 'right', labels: { color: corTexto, boxWidth: 12 } }
      }
    }
  });

  const ctxBalanco = document.getElementById('graficoBalanco').getContext('2d');
  if (chartBalanco) chartBalanco.destroy();

  chartBalanco = new Chart(ctxBalanco, {
    type: 'bar',
    data: {
      labels: ['Entradas', 'Custo Real', 'Sobra'],
      datasets: [{
        data: [dados.receitas, dados.despesas, Math.max(0, dados.sobra)],
        backgroundColor: ['#10b981', '#e11d48', '#6366f1'],
        borderRadius: 8
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        y: { ticks: { color: corTexto }, grid: { color: isDark ? '#334155' : '#e2e8f0' } },
        x: { ticks: { color: corTexto }, grid: { display: false } }
      }
    }
  });
}

function alternarTema() {
  document.documentElement.classList.toggle('dark');
  const isDark = document.documentElement.classList.contains('dark');
  localStorage.setItem(StorageService.KEYS.TEMA, isDark ? 'dark' : 'light');
  document.getElementById('btnTema').textContent = isDark ? '☀️' : '🌙';
  renderizar();
}

function exportarBackupJSON() {
  const payload = {
    versao: '0.4.0',
    exportadoEm: new Date().toISOString(),
    lancamentos,
    regrasCSV: StorageService.obterRegrasCSV()
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `financaspro_backup_${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
}

function importarBackupJSON(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function(e) {
    try {
      const dados = JSON.parse(e.target.result);
      if (Array.isArray(dados.lancamentos)) {
        lancamentos = StorageService.migrarLancamentos(dados.lancamentos);
        StorageService.salvarLancamentos(lancamentos);
        if (Array.isArray(dados.regrasCSV)) {
          regrasCSV = dados.regrasCSV;
          StorageService.salvarRegrasCSV(regrasCSV);
        }
        renderizar();
        alert('Backup restaurado com sucesso!');
      }
    } catch {
      alert('Arquivo de backup inválido.');
    }
  };
  reader.readAsText(file);
}

// Inicialização
if (localStorage.getItem(StorageService.KEYS.TEMA) === 'dark') {
  document.documentElement.classList.add('dark');
  document.getElementById('btnTema').textContent = '☀️';
}

inputFiltroMes.addEventListener('change', renderizar);
renderizar();
