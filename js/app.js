/**
 * Lógica Principal do FinançasPro:
 * - Motor de recorrência (única, parcelada X/N, fixa contínua)
 * - Cálculo líquido de cartões e terceiros bidirecional
 * - Gráficos e navegação entre meses
 */
let lancamentos = StorageService.obterLancamentos();
let chartTipos = null;
let chartBalanco = null;

const inputFiltroMes = document.getElementById('filtroMes');
inputFiltroMes.value = StorageService.obterUltimoMes();

function formatarMoeda(valor) {
  return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

// Utilitários de manipulação de YYYY-MM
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

function mudarAba(aba) {
  const painel = document.getElementById('abaPainel');
  const fatura = document.getElementById('abaFatura');
  const btnPainel = document.getElementById('tabBtnPainel');
  const btnFatura = document.getElementById('tabBtnFatura');

  const ativoClass = 'px-4 py-1.5 text-sm font-semibold rounded-lg bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-sm transition';
  const inativoClass = 'px-4 py-1.5 text-sm font-semibold rounded-lg text-slate-600 dark:text-slate-300 transition';

  if (aba === 'painel') {
    painel.classList.remove('hidden');
    fatura.classList.add('hidden');
    btnPainel.className = ativoClass;
    btnFatura.className = inativoClass;
  } else {
    painel.classList.add('hidden');
    fatura.classList.remove('hidden');
    btnFatura.className = ativoClass;
    btnPainel.className = inativoClass;
    renderizarRegrasCSV();
  }
}

function aoMudarNatureza() {
  const natureza = document.getElementById('natureza').value;
  const tipoConta = document.getElementById('tipoConta');
  const origem = document.getElementById('origem');

  if (natureza === 'receita') {
    tipoConta.disabled = true;
    origem.value = 'Débito / Pix';
  } else if (natureza === 'terceiro_no_meu_cartao') {
    tipoConta.value = 'Cartões';
    tipoConta.disabled = true;
    origem.value = 'Nubank';
  } else {
    tipoConta.disabled = false;
  }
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

  let mesFim = null;
  if (recorrencia === 'unica') {
    mesFim = mesAtual;
  } else if (recorrencia === 'parcelada' && qtdParcelas) {
    mesFim = somarMeses(mesAtual, qtdParcelas - 1);
  }

  const novoItem = {
    id: Date.now(),
    natureza,
    descricao: document.getElementById('descricao').value.trim(),
    valor: parseFloat(document.getElementById('valor').value),
    tipoConta: natureza === 'receita' ? 'Receita' : document.getElementById('tipoConta').value,
    origem: document.getElementById('origem').value,
    mesInicio: mesAtual,
    recorrencia,
    qtdParcelas,
    mesFim
  };

  lancamentos.push(novoItem);
  StorageService.salvarLancamentos(lancamentos);

  document.getElementById('descricao').value = '';
  document.getElementById('valor').value = '';
  renderizar();
});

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
  if (!confirm('Excluir este lançamento completamente de todos os meses?')) return;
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

// Retorna os itens ativos no mês selecionado com cálculo da parcela atual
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
      return { ...item, parcelaAtual };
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

  let qtdCartoes = 0;
  let qtdEmprestimos = 0;
  let qtdCasa = 0;
  let qtdTerceiros = 0;

  ativos.forEach(item => {
    if (item.natureza === 'receita') {
      totalReceitas += item.valor;
    } else if (item.natureza === 'terceiro_no_meu_cartao') {
      abatimentoTerceirosCartao += item.valor;
      qtdTerceiros++;
    } else {
      if (item.tipoConta === 'Cartões') {
        totalCartoesBruto += item.valor;
        qtdCartoes++;
      } else if (item.tipoConta === 'Empréstimos') {
        totalEmprestimos += item.valor;
        qtdEmprestimos++;
      } else if (item.tipoConta === 'Casa & Apê') {
        totalCasa += item.valor;
        qtdCasa++;
      } else if (item.tipoConta === 'Terceiros') {
        terceirosAPagar += item.valor;
        qtdTerceiros++;
      }
    }
  });

  const totalCartoesLiquido = Math.max(0, totalCartoesBruto - abatimentoTerceirosCartao);
  const custoRealMes = totalCartoesLiquido + totalEmprestimos + totalCasa + terceirosAPagar;
  const sobraReal = totalReceitas - custoRealMes;
  const saldoTerceirosLiquido = terceirosAPagar - abatimentoTerceirosCartao;

  // Atualiza Cards do Topo
  document.getElementById('cardReceitas').textContent = formatarMoeda(totalReceitas);
  document.getElementById('cardDespesas').textContent = formatarMoeda(custoRealMes);
  document.getElementById('subtextoAbatimento').textContent = abatimentoTerceirosCartao > 0
    ? `Já abatido ${formatarMoeda(abatimentoTerceirosCartao)} de terceiros`
    : 'Líquido após reembolsos';

  const elSobra = document.getElementById('cardSobra');
  elSobra.textContent = formatarMoeda(sobraReal);
  elSobra.className = `text-2xl font-bold mt-1 ${sobraReal >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`;

  const pct = totalReceitas > 0 ? Math.min(100, Math.round((custoRealMes / totalReceitas) * 100)) : (custoRealMes > 0 ? 100 : 0);
  document.getElementById('percentualGasto').textContent = `${pct}%`;
  const barra = document.getElementById('barraProgresso');
  barra.style.width = `${pct}%`;
  barra.className = `h-2.5 rounded-full transition-all duration-300 ${pct > 90 ? 'bg-rose-600' : pct > 75 ? 'bg-amber-500' : 'bg-emerald-500'}`;
  document.getElementById('textoStatusOrcamento').textContent = sobraReal >= 0
    ? `Disponível: ${formatarMoeda(sobraReal)}`
    : `Déficit de ${formatarMoeda(Math.abs(sobraReal))}`;

  // Atualiza os 4 Blocos
  document.getElementById('totalCartoes').textContent = formatarMoeda(totalCartoesLiquido);
  document.getElementById('qtdCartoes').textContent = `${qtdCartoes} itens`;
  document.getElementById('detalheCartoes').textContent = abatimentoTerceirosCartao > 0
    ? `Bruto: ${formatarMoeda(totalCartoesBruto)} (-${formatarMoeda(abatimentoTerceirosCartao)})`
    : 'Faturas consolidadas';

  document.getElementById('totalEmprestimos').textContent = formatarMoeda(totalEmprestimos);
  document.getElementById('qtdEmprestimos').textContent = `${qtdEmprestimos} itens`;

  document.getElementById('totalCasa').textContent = formatarMoeda(totalCasa);
  document.getElementById('qtdCasa').textContent = `${qtdCasa} itens`;

  document.getElementById('totalTerceiros').textContent = formatarMoeda(saldoTerceirosLiquido);
  document.getElementById('qtdTerceiros').textContent = `${qtdTerceiros} itens`;
  document.getElementById('detalheTerceiros').textContent = `Pagar: ${formatarMoeda(terceirosAPagar)} | Abater: ${formatarMoeda(abatimentoTerceirosCartao)}`;

  // Tabela filtrada
  const listaTabela = ativos.filter(item => {
    if (filtroBloco === 'Todos') return true;
    if (filtroBloco === 'Terceiros') return item.tipoConta === 'Terceiros' || item.natureza === 'terceiro_no_meu_cartao';
    return item.tipoConta === filtroBloco;
  });

  const tbody = document.getElementById('tabelaCorpo');
  if (listaTabela.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" class="py-8 text-center text-slate-400">Nenhum lançamento ativo neste mês.</td></tr>`;
  } else {
    tbody.innerHTML = listaTabela.map(item => {
      let textoFreq = 'Única';
      if (item.recorrencia === 'parcelada') {
        textoFreq = `Parcela ${item.parcelaAtual}/${item.qtdParcelas}`;
      } else if (item.recorrencia === 'fixa') {
        textoFreq = 'Fixa contínua';
      }

      const isEntradaOuAbatimento = item.natureza === 'receita' || item.natureza === 'terceiro_no_meu_cartao';
      const corValor = isEntradaOuAbatimento ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400';
      const sinal = isEntradaOuAbatimento ? '+' : '-';
      const badgeTipo = item.natureza === 'terceiro_no_meu_cartao' ? 'Abatimento Cartão' : item.tipoConta;

      return `
        <tr class="hover:bg-slate-50 dark:hover:bg-slate-700/40 transition">
          <td class="py-3 px-4 font-medium">${item.descricao}</td>
          <td class="py-3 px-4"><span class="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 dark:bg-slate-700">${badgeTipo}</span></td>
          <td class="py-3 px-4 text-slate-500 dark:text-slate-400">${item.origem}</td>
          <td class="py-3 px-4 text-xs font-medium text-indigo-600 dark:text-indigo-400">${textoFreq}</td>
          <td class="py-3 px-4 text-right font-bold ${corValor}">${sinal} ${formatarMoeda(item.valor)}</td>
          <td class="py-3 px-4 text-center whitespace-nowrap space-x-2">
            ${item.recorrencia !== 'unica' ? `<button onclick="encerrarRecorrenciaNesteMes(${item.id})" class="text-amber-600 dark:text-amber-400 hover:underline text-xs font-semibold">Encerrar aqui</button>` : ''}
            <button onclick="excluirLancamentoTotal(${item.id})" class="text-rose-600 dark:text-rose-400 hover:underline text-xs font-semibold">Excluir</button>
          </td>
        </tr>
      `;
    }).join('');
  }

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
    versao: '1.0',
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
        lancamentos = dados.lancamentos;
        StorageService.salvarLancamentos(lancamentos);
        if (Array.isArray(dados.regrasCSV)) {
          StorageService.salvarRegrasCSV(dados.regrasCSV);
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
