/**
 * Orquestrador Principal do FinançasPro (v0.3.3)
 * - Conecta eventos da DOM aos serviços de domínio e camada de renderização
 * - Piso Conservador Automático, Abertura Inteligente Pós-Dia 26, Holerite & Sazonais e Blindagem Raio-X
 */
(function initFinancasPro() {
  const inputFiltroMes = document.getElementById('filtroMes');
  inputFiltroMes.value = AppState.mesSelecionado;

  // Aplica tema salvo antes do primeiro render
  if (StorageService.obterTema() === 'dark') {
    document.documentElement.classList.add('dark');
    document.getElementById('btnTema').textContent = '☀️';
  }

  // --- Modal + Holerite & Entradas (Fechamento Dia 26) ---
  document.querySelectorAll('[data-open-holerite]').forEach(btn => {
    btn.addEventListener('click', () => ModalsUI.abrirModalHolerite());
  });
  document.getElementById('btnFecharModalHolerite').addEventListener('click', () => ModalsUI.fecharModalHolerite());
  document.getElementById('btnCancelarModalHolerite').addEventListener('click', () => ModalsUI.fecharModalHolerite());

  ['inputHoleriteBase', 'inputHoleriteExtras', 'inputHoleriteDescontos'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('input', () => ModalsUI.atualizarPreviewHolerite());
  });

  // Botão "Usar último holerite como base" (clona o mês anterior em 1 clique)
  document.getElementById('btnClonarUltimoHolerite').addEventListener('click', () => {
    const anterior = FinanceEngine.obterUltimoHoleriteAnterior(AppState.mesSelecionado);
    if (!anterior) {
      alert('Nenhum holerite fechado encontrado em meses anteriores para clonar.');
      return;
    }
    const { mesOrigem, dados } = anterior;
    document.getElementById('inputHoleriteBase').value = Number(dados.salarioBase || AppState.pisoConservador).toFixed(2);
    document.getElementById('inputHoleriteExtras').value = Number(dados.extrasSobreaviso || 0).toFixed(2);
    document.getElementById('inputHoleriteDescontos').value = Number(dados.descontosPontuais || 0).toFixed(2);
    document.getElementById('inputHoleriteObs').value = dados.observacao || `Clonado de ${mesOrigem}`;
    ModalsUI.atualizarPreviewHolerite();
  });

  // Salvar fechamento do holerite mensal
  document.getElementById('btnSalvarHoleriteMensal').addEventListener('click', () => {
    const mes = AppState.mesSelecionado;
    const base = parseFloat(document.getElementById('inputHoleriteBase').value) || 0;
    const extras = parseFloat(document.getElementById('inputHoleriteExtras').value) || 0;
    const descontos = parseFloat(document.getElementById('inputHoleriteDescontos').value) || 0;
    const observacao = document.getElementById('inputHoleriteObs').value.trim();

    if (base <= 0) {
      alert('Informe um valor válido para o Salário Líquido Base.');
      return;
    }

    const liquidoTotal = Math.max(0, Utils.arredondarMoeda(base + extras - descontos));
    AppState.holeritesMensais[mes] = {
      salarioBase: Utils.arredondarMoeda(base),
      extrasSobreaviso: Utils.arredondarMoeda(extras),
      descontosPontuais: Utils.arredondarMoeda(descontos),
      liquidoTotal,
      observacao,
      atualizadoEm: new Date().toISOString()
    };

    AppState.persistirHoleritesMensais();
    ModalsUI.fecharModalHolerite();
    RenderUI.atualizarTudo();
  });

  // Voltar mês para o Piso Conservador automático (desfazer fechamento pontual)
  document.getElementById('btnRemoverHoleriteMes').addEventListener('click', () => {
    const mes = AppState.mesSelecionado;
    if (!confirm(`Remover o fechamento manual de ${mes} e voltar a usar o Piso Conservador Automático?`)) return;
    delete AppState.holeritesMensais[mes];
    AppState.persistirHoleritesMensais();
    ModalsUI.fecharModalHolerite();
    RenderUI.atualizarTudo();
  });

  // Salvar Ganhos Adicionais / Sazonais Separados (13º, PLR, Férias)
  document.getElementById('btnSalvarSazonais').addEventListener('click', () => {
    const ano = AppState.mesSelecionado.slice(0, 4);
    const decimoTerceiro = Math.max(0, Utils.arredondarMoeda(parseFloat(document.getElementById('inputSazonal13').value) || 0));
    const plrBonus = Math.max(0, Utils.arredondarMoeda(parseFloat(document.getElementById('inputSazonalPLR').value) || 0));
    const feriasOutros = Math.max(0, Utils.arredondarMoeda(parseFloat(document.getElementById('inputSazonalFerias').value) || 0));

    AppState.ganhosSazonais[ano] = {
      decimoTerceiro,
      plrBonus,
      feriasOutros
    };
    AppState.persistirGanhosSazonais();
    ModalsUI.fecharModalHolerite();
    RenderUI.atualizarTudo();
  });

  // Atualizar Piso Conservador Global (reajuste salarial)
  document.getElementById('btnSalvarPisoGlobal').addEventListener('click', () => {
    const novoPiso = parseFloat(document.getElementById('inputPisoGlobal').value);
    if (isNaN(novoPiso) || novoPiso <= 0) {
      alert('Informe um valor válido maior que zero para o Piso Conservador.');
      return;
    }
    AppState.pisoConservador = Utils.arredondarMoeda(novoPiso);
    AppState.persistirPisoConservador();
    document.getElementById('inputHoleriteBase').value = AppState.pisoConservador.toFixed(2);
    ModalsUI.atualizarPreviewHolerite();
    RenderUI.atualizarTudo();
    alert(`Piso Conservador global atualizado para ${Utils.formatarMoeda(AppState.pisoConservador)}!`);
  });

  // --- Handlers de Formulário ---
  function sincronizarCamposFormulario() {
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
      if (tipoConta.value === 'Casa & Apê') categoriaSelect.value = 'Casa & Contas Fixas';
      else if (tipoConta.value === 'Empréstimos') categoriaSelect.value = 'Empréstimos & Crédito';
      else if (tipoConta.value === 'Terceiros') categoriaSelect.value = 'Terceiros';
      else categoriaSelect.value = 'Outros Gastos';
    }
  }

  document.getElementById('natureza').addEventListener('change', sincronizarCamposFormulario);
  document.getElementById('tipoConta').addEventListener('change', sincronizarCamposFormulario);

  document.getElementById('recorrencia').addEventListener('change', (e) => {
    document.getElementById('boxParcelas').classList.toggle('hidden', e.target.value !== 'parcelada');
  });

  document.getElementById('formLancamento').addEventListener('submit', (e) => {
    e.preventDefault();
    const mesAtual = AppState.mesSelecionado;
    const natureza = document.getElementById('natureza').value;
    const recorrencia = document.getElementById('recorrencia').value;
    const qtdParcelas = recorrencia === 'parcelada' ? parseInt(document.getElementById('qtdParcelas').value, 10) : null;
    const valorNum = parseFloat(document.getElementById('valor').value);
    const diaVencRaw = document.getElementById('diaVencimento').value;
    const diaVencimento = diaVencRaw ? parseInt(diaVencRaw, 10) : null;
    const jaPago = document.getElementById('jaPagoNoMes').checked;

    if (isNaN(valorNum) || valorNum <= 0) return;

    let mesFim = null;
    if (recorrencia === 'unica') {
      mesFim = mesAtual;
    } else if (recorrencia === 'parcelada' && qtdParcelas) {
      mesFim = Utils.somarMeses(mesAtual, qtdParcelas - 1);
    }

    const pagamentosPorMes = jaPago
      ? { [mesAtual]: { pago: true, valorPago: Utils.arredondarMoeda(valorNum) } }
      : {};

    AppState.lancamentos.push({
      id: Date.now(),
      natureza,
      descricao: document.getElementById('descricao').value.trim(),
      valor: Utils.arredondarMoeda(valorNum),
      tipoConta: natureza === 'receita' ? 'Receita' : document.getElementById('tipoConta').value,
      categoria: natureza === 'receita' ? 'Salário & Entradas' : document.getElementById('categoriaLancamento').value,
      origem: document.getElementById('origem').value,
      mesInicio: mesAtual,
      recorrencia,
      qtdParcelas,
      mesFim,
      diaVencimento,
      pagamentosPorMes
    });

    AppState.persistirLancamentos();

    document.getElementById('descricao').value = '';
    document.getElementById('valor').value = '';
    document.getElementById('diaVencimento').value = '';
    document.getElementById('jaPagoNoMes').checked = false;
    RenderUI.atualizarTudo();
  });

  // --- Controles Globais ---
  inputFiltroMes.addEventListener('change', (e) => {
    AppState.definirMes(e.target.value);
    RenderUI.atualizarTudo();
  });

  document.getElementById('filtroBloco').addEventListener('change', (e) => {
    AppState.filtroBlocoAtivo = e.target.value;
    RenderUI.atualizarTudo();
  });

  document.getElementById('btnTema').addEventListener('click', () => {
    document.documentElement.classList.toggle('dark');
    const isDark = document.documentElement.classList.contains('dark');
    StorageService.salvarTema(isDark ? 'dark' : 'light');
    document.getElementById('btnTema').textContent = isDark ? '☀️' : '🌙';
    RenderUI.atualizarTudo();
  });

  document.getElementById('btnExportarBackup').addEventListener('click', () => {
    const payload = {
      versao: window.APP_VERSION_INFO?.version || '0.3.3',
      exportadoEm: new Date().toISOString(),
      pisoConservador: AppState.pisoConservador,
      holeritesMensais: AppState.holeritesMensais,
      ganhosSazonais: AppState.ganhosSazonais,
      lancamentos: AppState.lancamentos,
      regrasCSV: AppState.regrasCSV
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `financaspro_backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  });

  document.getElementById('inputRestaurarBackup').addEventListener('change', (event) => {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const dados = JSON.parse(e.target.result);
        if (Array.isArray(dados.lancamentos)) {
          AppState.lancamentos = StorageService.migrarLancamentos(dados.lancamentos);
          AppState.persistirLancamentos();
          if (Array.isArray(dados.regrasCSV)) {
            AppState.regrasCSV = dados.regrasCSV;
            AppState.persistirRegrasCSV();
          }
          if (typeof dados.pisoConservador === 'number' && dados.pisoConservador > 0) {
            AppState.pisoConservador = Utils.arredondarMoeda(dados.pisoConservador);
            AppState.persistirPisoConservador();
          }
          if (dados.holeritesMensais && typeof dados.holeritesMensais === 'object') {
            AppState.holeritesMensais = dados.holeritesMensais;
            AppState.persistirHoleritesMensais();
          }
          if (dados.ganhosSazonais && typeof dados.ganhosSazonais === 'object') {
            AppState.ganhosSazonais = dados.ganhosSazonais;
            AppState.persistirGanhosSazonais();
          }
          RenderUI.atualizarTudo();
          alert('Backup restaurado com sucesso!');
        } else {
          alert('Arquivo JSON sem lista válida de lançamentos.');
        }
      } catch {
        alert('Arquivo de backup inválido.');
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  });

  document.getElementById('btnCarregarExemplo').addEventListener('click', () => {
    const mesExemplo = StorageService.obterMesInicial();
    if (!confirm(`Carregar os dados iniciais de exemplo para ${mesExemplo}?`)) return;
    AppState.lancamentos = StorageService.obterDadosExemplo();
    AppState.persistirLancamentos();
    AppState.definirMes(mesExemplo);
    inputFiltroMes.value = mesExemplo;
    RenderUI.atualizarTudo();
  });

  // --- CSV & Modais ---
  document.querySelectorAll('[data-open-csv]').forEach(btn => {
    btn.addEventListener('click', () => ModalsUI.abrirModalCSV());
  });
  document.getElementById('btnFecharModalCSV').addEventListener('click', () => ModalsUI.fecharModalCSV());
  document.getElementById('btnCancelarModalCSV').addEventListener('click', () => ModalsUI.fecharModalCSV());

  function concluirImportacaoCSV(itensBrutos) {
    const resultado = CsvService.importarParaEstado(itensBrutos, {
      mesAlvo: AppState.mesSelecionado,
      origemCartao: document.getElementById('origemFaturaCSV').value,
      modoImportacao: document.getElementById('modoImportacaoCSV').value
    });

    if (!resultado.ok) {
      alert(resultado.mensagem);
      return;
    }

    AppState.expandirItensCSVTabela = true;
    ModalsUI.fecharModalCSV();
    document.getElementById('textoCSVManual').value = '';
    RenderUI.atualizarTudo();

    document.getElementById('textoBannerImportacao').textContent = resultado.resumoTexto;
    document.getElementById('bannerFeedbackImportacao').classList.remove('hidden');
  }

  document.getElementById('inputArquivoCSV').addEventListener('change', (event) => {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => concluirImportacaoCSV(CsvService.parseTextoCSV(e.target.result));
    reader.readAsText(file, 'UTF-8');
    event.target.value = '';
  });

  document.getElementById('btnImportarTextoCSV').addEventListener('click', () => {
    const texto = document.getElementById('textoCSVManual').value;
    concluirImportacaoCSV(CsvService.parseTextoCSV(texto));
  });

  // Modal Pagamento
  document.getElementById('btnFecharModalPagamento').addEventListener('click', () => ModalsUI.fecharModalPagamento());
  document.getElementById('btnCancelarModalPagamento').addEventListener('click', () => ModalsUI.fecharModalPagamento());

  document.getElementById('btnConfirmarPagamento').addEventListener('click', () => {
    const id = AppState.idItemModalPagamento;
    if (!id) return;
    const item = AppState.lancamentos.find(l => l.id === id);
    if (!item) return;

    const valInformado = parseFloat(document.getElementById('inputValorRealPagamento').value);
    const valFinal = !isNaN(valInformado) && valInformado > 0 ? valInformado : item.valor;

    if (!item.pagamentosPorMes) item.pagamentosPorMes = {};
    item.pagamentosPorMes[AppState.mesSelecionado] = {
      pago: true,
      valorPago: Utils.arredondarMoeda(valFinal)
    };

    AppState.persistirLancamentos();
    ModalsUI.fecharModalPagamento();
    RenderUI.atualizarTudo();
  });

  document.getElementById('btnMarcarPendenteModal').addEventListener('click', () => {
    const id = AppState.idItemModalPagamento;
    if (!id) return;
    const item = AppState.lancamentos.find(l => l.id === id);
    if (item && item.pagamentosPorMes && item.pagamentosPorMes[AppState.mesSelecionado]) {
      delete item.pagamentosPorMes[AppState.mesSelecionado];
      AppState.persistirLancamentos();
    }
    ModalsUI.fecharModalPagamento();
    RenderUI.atualizarTudo();
  });

  // Modal Regras CSV & Banners
  document.getElementById('btnAbrirModalRegras').addEventListener('click', () => ModalsUI.abrirModalRegras());
  document.getElementById('btnFecharModalRegras').addEventListener('click', () => ModalsUI.fecharModalRegras());
  document.getElementById('btnConcluirModalRegras').addEventListener('click', () => ModalsUI.fecharModalRegras());

  document.getElementById('btnAdicionarRegraCSV').addEventListener('click', () => {
    const palavraInput = document.getElementById('novaPalavra');
    const catInput = document.getElementById('novaCategoriaRegra');
    if (!palavraInput.value.trim() || !catInput.value.trim()) return;

    CsvService.salvarRegra(palavraInput.value, catInput.value);
    palavraInput.value = '';
    catInput.value = '';
    ModalsUI.renderizarListaRegras();
    RenderUI.atualizarTudo();
  });

  document.getElementById('listaRegrasCSV').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action="remover-regra"]');
    if (!btn) return;
    CsvService.removerRegra(parseInt(btn.dataset.index, 10));
    ModalsUI.renderizarListaRegras();
    RenderUI.atualizarTudo();
  });

  document.getElementById('btnAceitarSugestaoRegra').addEventListener('click', () => {
    if (!AppState.sugestaoRegraPendente) return;
    CsvService.salvarRegra(AppState.sugestaoRegraPendente.palavra, AppState.sugestaoRegraPendente.categoria);
    ModalsUI.fecharSugestaoRegra();
    RenderUI.atualizarTudo();
  });

  document.getElementById('btnFecharSugestaoRegra').addEventListener('click', () => ModalsUI.fecharSugestaoRegra());
  document.getElementById('btnFecharBannerImportacao').addEventListener('click', () => {
    document.getElementById('bannerFeedbackImportacao').classList.add('hidden');
  });

  // --- Filtros Rápidos & Raio-X ---
  ['todos', 'pendentes', 'fixas_parcelas', 'csv', 'terceiros'].forEach(filtro => {
    const btn = document.getElementById(`btnFiltro_${filtro}`);
    if (btn) {
      btn.addEventListener('click', () => {
        AppState.filtroRapidoAtivo = filtro;
        RenderUI.atualizarTudo();
      });
    }
  });

  document.getElementById('btnLimparFiltroCategoria').addEventListener('click', () => {
    AppState.filtroCategoriaAtiva = null;
    RenderUI.atualizarTudo();
  });

  document.getElementById('gridRaioXCategorias').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action="filtrar-categoria"]');
    if (!btn) return;
    const cat = btn.dataset.categoria;
    AppState.filtroCategoriaAtiva = (AppState.filtroCategoriaAtiva === cat) ? null : cat;
    RenderUI.atualizarTudo();
  });

  document.getElementById('btnToggleExpandirCSV').addEventListener('click', () => {
    AppState.expandirItensCSVTabela = !AppState.expandirItensCSVTabela;
    RenderUI.atualizarTudo();
  });

  // --- Delegação de Eventos da Tabela ---
  const tabelaCorpo = document.getElementById('tabelaCorpo');

  tabelaCorpo.addEventListener('click', (e) => {
    const target = e.target.closest('[data-action]');
    if (!target) return;

    const action = target.dataset.action;
    const id = target.dataset.id ? Number(target.dataset.id) : null;

    if (action === 'abrir-pagamento' && id) {
      ModalsUI.abrirModalPagamento(id);
    } else if (action === 'expandir-csv') {
      AppState.expandirItensCSVTabela = !AppState.expandirItensCSVTabela;
      RenderUI.atualizarTudo();
    } else if (action === 'toggle-bloco-csv') {
      const cartao = target.dataset.cartao;
      const marcarPago = target.dataset.pago === 'true';
      AppState.lancamentos.forEach(item => {
        if (item.importadoCSV && item.mesInicio === AppState.mesSelecionado && item.origem === cartao) {
          if (!item.pagamentosPorMes) item.pagamentosPorMes = {};
          if (marcarPago) {
            item.pagamentosPorMes[AppState.mesSelecionado] = { pago: true, valorPago: item.valor };
          } else {
            delete item.pagamentosPorMes[AppState.mesSelecionado];
          }
        }
      });
      AppState.persistirLancamentos();
      RenderUI.atualizarTudo();
    } else if (action === 'remover-csv-cartao') {
      const cartao = target.dataset.cartao;
      if (!confirm(`Remover todos os itens importados via CSV de "${cartao}" no mês ${AppState.mesSelecionado}?`)) return;
      AppState.lancamentos = AppState.lancamentos.filter(
        l => !(l.mesInicio === AppState.mesSelecionado && l.origem === cartao && l.importadoCSV === true)
      );
      AppState.persistirLancamentos();
      document.getElementById('bannerFeedbackImportacao').classList.add('hidden');
      RenderUI.atualizarTudo();
    } else if (action === 'toggle-terceiro-csv' && id) {
      const item = AppState.lancamentos.find(l => l.id === id);
      if (!item) return;
      item.terceiroNoCartao = !item.terceiroNoCartao;
      if (item.terceiroNoCartao) {
        item.categoriaAnterior = item.categoria;
        item.categoria = 'Terceiros';
      } else {
        item.categoria = item.categoriaAnterior || CsvService.classificarDescricao(item.descricao, AppState.regrasCSV);
      }
      AppState.persistirLancamentos();
      RenderUI.atualizarTudo();
    } else if (action === 'encerrar-recorrencia' && id) {
      const item = AppState.lancamentos.find(l => l.id === id);
      if (!item) return;
      if (!confirm(`Deseja encerrar "${item.descricao}" a partir de ${AppState.mesSelecionado} (mantendo nos meses anteriores)?`)) return;
      if (item.mesInicio === AppState.mesSelecionado) {
        AppState.lancamentos = AppState.lancamentos.filter(l => l.id !== id);
      } else {
        item.mesFim = Utils.somarMeses(AppState.mesSelecionado, -1);
      }
      AppState.persistirLancamentos();
      RenderUI.atualizarTudo();
    } else if (action === 'excluir-lancamento' && id) {
      if (!confirm('Excluir este lançamento completamente?')) return;
      AppState.lancamentos = AppState.lancamentos.filter(l => l.id !== id);
      AppState.persistirLancamentos();
      RenderUI.atualizarTudo();
    }
  });

  tabelaCorpo.addEventListener('change', (e) => {
    const select = e.target.closest('select[data-action="alterar-categoria"]');
    if (!select) return;

    const id = Number(select.dataset.id);
    const novaCategoria = select.value;
    const item = AppState.lancamentos.find(l => l.id === id);
    if (!item) return;

    item.categoria = novaCategoria;
    if (novaCategoria === 'Terceiros' && item.importadoCSV) {
      item.terceiroNoCartao = true;
    } else if (item.importadoCSV && item.terceiroNoCartao && novaCategoria !== 'Terceiros') {
      item.terceiroNoCartao = false;
    }

    AppState.persistirLancamentos();
    RenderUI.atualizarTudo();

    if (item.importadoCSV && novaCategoria !== 'Outros Gastos' && novaCategoria !== 'Terceiros') {
      const palavra = CsvService.extrairPalavraChaveSugerida(item.descricao);
      if (palavra) {
        ModalsUI.exibirSugestaoRegra(palavra, novaCategoria);
      }
    }
  });

  // Renderização inicial
  RenderUI.atualizarTudo();
})();
