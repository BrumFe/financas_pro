/**
 * Gerenciamento dos Modais (Holerite & Entradas, Importação CSV, Baixa de Pagamento e Regras Automáticas)
 */
const ModalsUI = {
  abrirModalHolerite() {
    const mes = AppState.mesSelecionado;
    const ano = mes.slice(0, 4);
    const holeriteAtual = AppState.holeritesMensais[mes];
    const sazonalAno = AppState.ganhosSazonais[ano] || {};

    document.getElementById('tituloModalHolerite').textContent = `Holerite & Entradas (${mes})`;
    document.getElementById('anoSazonalLabel').textContent = ano;

    document.getElementById('inputHoleriteBase').value = holeriteAtual
      ? Number(holeriteAtual.salarioBase).toFixed(2)
      : Number(AppState.pisoConservador).toFixed(2);
    document.getElementById('inputHoleriteExtras').value = holeriteAtual
      ? Number(holeriteAtual.extrasSobreaviso || 0).toFixed(2)
      : '0.00';
    document.getElementById('inputHoleriteDescontos').value = holeriteAtual
      ? Number(holeriteAtual.descontosPontuais || 0).toFixed(2)
      : '0.00';
    document.getElementById('inputHoleriteObs').value = holeriteAtual?.observacao || '';

    const btnRemoverFechamento = document.getElementById('btnRemoverHoleriteMes');
    if (btnRemoverFechamento) {
      btnRemoverFechamento.classList.toggle('hidden', !holeriteAtual);
    }

    document.getElementById('inputSazonal13').value = Number(sazonalAno.decimoTerceiro || 0).toFixed(2);
    document.getElementById('inputSazonalPLR').value = Number(sazonalAno.plrBonus || 0).toFixed(2);
    document.getElementById('inputSazonalFerias').value = Number(sazonalAno.feriasOutros || 0).toFixed(2);

    document.getElementById('inputPisoGlobal').value = Number(AppState.pisoConservador).toFixed(2);

    this.atualizarPreviewHolerite();
    document.getElementById('modalHolerite').classList.remove('hidden');
  },

  fecharModalHolerite() {
    document.getElementById('modalHolerite').classList.add('hidden');
  },

  atualizarPreviewHolerite() {
    const base = parseFloat(document.getElementById('inputHoleriteBase').value) || 0;
    const extras = parseFloat(document.getElementById('inputHoleriteExtras').value) || 0;
    const descontos = parseFloat(document.getElementById('inputHoleriteDescontos').value) || 0;
    const liquido = Math.max(0, Utils.arredondarMoeda(base + extras - descontos));

    const elPreview = document.getElementById('previewLiquidoHolerite');
    if (elPreview) {
      elPreview.textContent = Utils.formatarMoeda(liquido);
    }
  },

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
    this.popularSelectCategoriasRegra();
    this.renderizarListaRegras();
    document.getElementById('modalRegrasCSV').classList.remove('hidden');
  },

  fecharModalRegras() {
    document.getElementById('modalRegrasCSV').classList.add('hidden');
  },

  popularSelectCategoriasRegra() {
    const select = document.getElementById('novaCategoriaRegra');
    if (!select) return;
    select.innerHTML = StorageService.CATEGORIAS_PADRAO
      .map(cat => `<option value="${Utils.escapeHTML(cat)}">${Utils.escapeHTML(cat)}</option>`)
      .join('');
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
  },

  fecharTodosModais() {
    this.fecharModalHolerite();
    this.fecharModalCSV();
    this.fecharModalPagamento();
    this.fecharModalRegras();
  }
};
