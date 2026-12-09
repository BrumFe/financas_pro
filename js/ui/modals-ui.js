/**
 * Gerenciamento dos Modais (Importação CSV, Baixa de Pagamento e Regras Automáticas)
 */
const ModalsUI = {
  abrirModalCSV() {
    document.getElementById('modalImportarCSV').classList.remove('hidden');
    document.getElementById('origemFaturaCSV').value = 'Nubank';
  },

  fecharModalCSV() {
    document.getElementById('modalImportarCSV').classList.add('hidden');
  },

  abrirModalPagamento(id) {
    const item = AppState.lancamentos.find(l => l.id === id);
    if (!item) return;

    const { pago, valorEfetivo } = FinanceEngine.obterStatusNoMes(item, AppState.mesSelecionado);
    AppState.idItemModalPagamento = id;

    document.getElementById('tituloModalPagamento').textContent = item.descricao;
    document.getElementById('subtituloModalPagamento').textContent =
      `Mês ${AppState.mesSelecionado} • Valor base previsto: ${Utils.formatarMoeda(item.valor)}`;
    document.getElementById('inputValorRealPagamento').value = valorEfetivo.toFixed(2);

    const btnReabrir = document.getElementById('btnMarcarPendenteModal');
    btnReabrir.classList.toggle('hidden', !pago);

    document.getElementById('modalConfirmarPagamento').classList.remove('hidden');
  },

  fecharModalPagamento() {
    AppState.idItemModalPagamento = null;
    document.getElementById('modalConfirmarPagamento').classList.add('hidden');
  },

  abrirModalRegras() {
    this.renderizarListaRegras();
    document.getElementById('modalRegrasCSV').classList.remove('hidden');
  },

  fecharModalRegras() {
    document.getElementById('modalRegrasCSV').classList.add('hidden');
  },

  renderizarListaRegras() {
    const container = document.getElementById('listaRegrasCSV');
    if (!container) return;

    container.innerHTML = AppState.regrasCSV.map((regra, idx) => `
      <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-700 border border-slate-300 dark:border-slate-600">
        <strong>"${Utils.escapeHTML(regra.palavra)}"</strong> &rarr; ${Utils.escapeHTML(regra.categoria)}
        <button type="button" data-action="remover-regra" data-index="${idx}" class="text-rose-500 hover:text-rose-700 font-bold ml-1" title="Remover regra">&times;</button>
      </span>
    `).join('');
  },

  exibirSugestaoRegra(palavra, categoria) {
    AppState.sugestaoRegraPendente = { palavra, categoria };
    const banner = document.getElementById('bannerSugestaoRegra');
    document.getElementById('textoSugestaoRegra').textContent =
      `Deseja classificar automaticamente lançamentos com "${palavra}" como "${categoria}"?`;
    banner.classList.remove('hidden');
  },

  fecharSugestaoRegra() {
    AppState.sugestaoRegraPendente = null;
    const banner = document.getElementById('bannerSugestaoRegra');
    if (banner) banner.classList.add('hidden');
  }
};
