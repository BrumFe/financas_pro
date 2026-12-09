/**
 * Camada de Renderização da Interface (Cards Executivos, Sazonal Anual, Blocos, Raio-X Blindado e Tabela)
 */
const RenderUI = {
  atualizarTudo() {
    const inputMes = document.getElementById('filtroMes');
    if (inputMes && inputMes.value !== AppState.mesSelecionado) {
      inputMes.value = AppState.mesSelecionado;
    }

    const bannerBackup = document.getElementById('bannerAlertaBackup');
    if (bannerBackup) {
      bannerBackup.classList.toggle('hidden', !StorageService.precisaAlertaBackup());
    }

    const ativos = FinanceEngine.obterItensDoMes(AppState.lancamentos, AppState.mesSelecionado);
    const resumo = FinanceEngine.calcularResumoMensal(ativos, AppState.mesSelecionado);
    const anoAtual = AppState.mesSelecionado.slice(0, 4);
    const resumoSazonal = FinanceEngine.obterResumoSazonalAnual(anoAtual);

    this.renderizarCardsExecutivos(resumo, resumoSazonal);
    this.renderizarBlocosPorConta(resumo);
    this.renderizarRaioXCategorias(resumo);
    this.atualizarBotoesFiltroRapido();
    this.renderizarTabelaUnificada(ativos);
    ChartsUI.atualizar(resumo);
  },

  renderizarCardsExecutivos(resumo, resumoSazonal) {
    document.getElementById('cardReceitas').textContent = Utils.formatarMoeda(resumo.totalReceitas);

    const badgeHolerite = document.getElementById('badgeStatusHolerite');
    const subtextoReceitas = document.getElementById('subtextoReceitas');

    if (resumo.infoHolerite.possuiHoleriteFechado) {
      badgeHolerite.textContent = 'Holerite Fechado';
      badgeHolerite.className = 'text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300';
      const det = resumo.infoHolerite.detalhes;
      const extras = Number(det.extrasSobreaviso || 0);
      const desc = Number(det.descontosPontuais || 0);
      const partes = [`Base: ${Utils.formatarMoeda(det.salarioBase)}`];
      if (extras > 0) partes.push(`+${Utils.formatarMoeda(extras)} extras`);
      if (desc > 0) partes.push(`-${Utils.formatarMoeda(desc)} desc.`);
      if (resumo.receitasAvulsas > 0) partes.push(`+${Utils.formatarMoeda(resumo.receitasAvulsas)} avulsas`);
      subtextoReceitas.textContent = partes.join(' • ');
    } else {
      badgeHolerite.textContent = 'Piso Conservador';
      badgeHolerite.className = 'text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 dark:bg-indigo-900/50 dark:text-indigo-300';
      subtextoReceitas.textContent = resumo.receitasAvulsas > 0
        ? `Piso base (${Utils.formatarMoeda(resumo.pisoGarantido)}) + ${Utils.formatarMoeda(resumo.receitasAvulsas)} avulsas`
        : 'Base garantida sem extras/sobreaviso';
    }

    document.getElementById('cardDespesas').textContent = Utils.formatarMoeda(resumo.custoRealMes);
    document.getElementById('subtextoAbatimento').textContent = resumo.abatimentoTerceirosCartao > 0
      ? `Já abatido ${Utils.formatarMoeda(resumo.abatimentoTerceirosCartao)} de terceiros`
      : 'Líquido após reembolsos';

    const elSobra = document.getElementById('cardSobra');
    elSobra.textContent = Utils.formatarMoeda(resumo.sobraReal);
    elSobra.className = `text-2xl font-bold mt-1 ${
      resumo.sobraReal >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
    }`;

    const pctPiso = resumo.percentualComprometidoPiso;
    const pctBarra = Math.min(100, Math.max(0, pctPiso));
    document.getElementById('percentualGasto').textContent = `${pctPiso}% do piso`;
    const barra = document.getElementById('barraProgresso');
    barra.style.width = `${pctBarra}%`;
    barra.className = `h-2 rounded-full transition-all duration-300 ${
      pctPiso > 100 ? 'bg-rose-600' : pctPiso > 85 ? 'bg-amber-500' : 'bg-indigo-600'
    }`;

    document.getElementById('cardFaltaPagar').textContent = Utils.formatarMoeda(resumo.totalFaltaPagar);
    const infoTerceirosPendente = resumo.faltaReceberTerceiros > 0
      ? ` • A receber terc.: ${Utils.formatarMoeda(resumo.faltaReceberTerceiros)}`
      : '';
    document.getElementById('subtextoFaltaPagar').textContent =
      `${resumo.qtdPendentes} pendente(s) • Pago: ${Utils.formatarMoeda(resumo.totalJaPago)}${infoTerceirosPendente}`;

    document.getElementById('tituloCardSazonalAnual').textContent = `Ganhos Sazonais (${resumoSazonal.ano})`;
    document.getElementById('cardSazonalAnualTotal').textContent = Utils.formatarMoeda(resumoSazonal.totalAnual);
    document.getElementById('detalheSazonalAnual').textContent =
      `13º: ${Utils.formatarMoeda(resumoSazonal.decimoTerceiro)} • PLR: ${Utils.formatarMoeda(resumoSazonal.plrBonus)} • Férias/Outros: ${Utils.formatarMoeda(resumoSazonal.feriasOutros)}`;
  },

  renderizarBlocosPorConta(resumo) {
    document.getElementById('totalCartoes').textContent = Utils.formatarMoeda(resumo.totalCartoesLiquido);
    document.getElementById('qtdCartoes').textContent = `${resumo.qtdCartoes} itens`;
    document.getElementById('detalheCartoes').textContent = resumo.abatimentoTerceirosCartao > 0
      ? `Bruto: ${Utils.formatarMoeda(resumo.totalCartoesBruto)} (-${Utils.formatarMoeda(resumo.abatimentoTerceirosCartao)})`
      : 'Nubank, Santander e outros';

    document.getElementById('totalEmprestimos').textContent = Utils.formatarMoeda(resumo.totalEmprestimos);
    document.getElementById('qtdEmprestimos').textContent = `${resumo.qtdEmprestimos} itens`;

    document.getElementById('totalCasa').textContent = Utils.formatarMoeda(resumo.totalCasa);
    document.getElementById('qtdCasa').textContent = `${resumo.qtdCasa} itens`;

    document.getElementById('totalTerceiros').textContent = Utils.formatarMoeda(resumo.saldoTerceirosLiquido);
    document.getElementById('qtdTerceiros').textContent = `${resumo.qtdTerceiros} itens`;
    document.getElementById('detalheTerceiros').textContent =
      `Pagar: ${Utils.formatarMoeda(resumo.terceirosAPagar)} | Abater: ${Utils.formatarMoeda(resumo.abatimentoTerceirosCartao)}`;
  },

  renderizarRaioXCategorias(resumo) {
    const { mapaCategorias, custoRealMes, pisoGarantido, percentualComprometidoPiso, sobraSobrePiso } = resumo;
    const container = document.getElementById('gridRaioXCategorias');
    const chipFiltro = document.getElementById('chipFiltroCategoriaAtiva');

    const elBlindagem = document.getElementById('bannerBlindagemPiso');
    if (elBlindagem) {
      const cabeNoPiso = sobraSobrePiso >= 0;
      elBlindagem.className = `px-3.5 py-2 rounded-xl border text-xs flex flex-wrap items-center justify-between gap-2 ${
        cabeNoPiso
          ? 'bg-emerald-50/70 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
          : 'bg-rose-50/80 dark:bg-rose-900/20 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
      }`;
      elBlindagem.innerHTML = `
        <div class="flex items-center gap-2">
          <span class="font-bold">🛡️ Blindagem sobre Piso Garantido (${Utils.formatarMoeda(pisoGarantido)}):</span>
          <span><strong>${percentualComprometidoPiso}%</strong> comprometido</span>
        </div>
        <span class="font-semibold">
          ${cabeNoPiso
            ? `✓ Cabe no salário base (folga de ${Utils.formatarMoeda(sobraSobrePiso)} sem extras)`
            : `⚠️ Ultrapassa o piso base em ${Utils.formatarMoeda(Math.abs(sobraSobrePiso))} (depende de extras/sobreaviso)`}
        </span>
      `;
    }

    if (AppState.filtroCategoriaAtiva) {
      chipFiltro.classList.remove('hidden');
      document.getElementById('nomeFiltroCategoriaAtiva').textContent = AppState.filtroCategoriaAtiva;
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
      const isCreditoLiquido = info.total < 0;
      const pctGasto = (!isCreditoLiquido && custoRealMes > 0)
        ? Math.max(0, Math.round((info.total / custoRealMes) * 100))
        : 0;
      const pctPiso = (!isCreditoLiquido && pisoGarantido > 0)
        ? Math.max(0, Math.round((info.total / pisoGarantido) * 100))
        : 0;
      const isSelected = AppState.filtroCategoriaAtiva === cat;
      const borderClass = isSelected
        ? 'border-indigo-600 ring-2 ring-indigo-500/30 bg-indigo-50/60 dark:bg-indigo-900/20'
        : 'border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-700/30 hover:border-indigo-400';

      const badgeDireito = isCreditoLiquido
        ? `<span class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300 shrink-0">Estorno</span>`
        : `<span class="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 shrink-0" title="Peso sobre o piso garantido">${pctPiso}% piso</span>`;

      return `
        <button type="button" data-action="filtrar-categoria" data-categoria="${Utils.escapeHTML(cat)}" class="text-left p-3.5 rounded-xl border ${borderClass} transition">
          <div class="flex justify-between items-start gap-2">
            <span class="text-xs font-bold text-slate-700 dark:text-slate-200 line-clamp-1">${Utils.escapeHTML(cat)}</span>
            ${badgeDireito}
          </div>
          <p class="text-base font-bold mt-1 ${isCreditoLiquido ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-900 dark:text-white'}">${Utils.formatarMoeda(info.total)}</p>
          <div class="w-full bg-slate-200 dark:bg-slate-600 h-1.5 rounded-full overflow-hidden mt-2">
            <div class="${isCreditoLiquido ? 'bg-emerald-500' : 'bg-indigo-600'} h-1.5 rounded-full" style="width: ${isCreditoLiquido ? 100 : Math.min(100, pctPiso)}%"></div>
          </div>
          <p class="text-[11px] text-slate-400 mt-1.5">${info.qtd} item(ns) • ${isCreditoLiquido ? 'Saldo credor no mês' : `${pctGasto}% dos gastos`}</p>
        </button>
      `;
    }).join('');
  },

  atualizarBotoesFiltroRapido() {
    const filtros = ['todos', 'pendentes', 'fixas_parcelas', 'csv', 'terceiros'];
    filtros.forEach(f => {
      const btn = document.getElementById(`btnFiltro_${f}`);
      if (!btn) return;
      if (AppState.filtroRapidoAtivo === f) {
        btn.className = 'px-3 py-1.5 text-xs font-semibold rounded-lg bg-indigo-600 text-white shadow-sm transition';
      } else {
        btn.className = 'px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 transition';
      }
    });
  },

  renderizarTabelaUnificada(ativos) {
    const tbody = document.getElementById('tabelaCorpo');
    const btnExpandir = document.getElementById('btnToggleExpandirCSV');

    const filtrados = FinanceEngine.filtrarItens(ativos, {
      filtroBloco: AppState.filtroBlocoAtivo,
      filtroCategoria: AppState.filtroCategoriaAtiva,
      filtroRapido: AppState.filtroRapidoAtivo,
      termoBusca: AppState.termoBusca
    });

    const itensCSVFiltrados = filtrados.filter(i => i.importadoCSV);
    const outrosItens = filtrados.filter(i => !i.importadoCSV);

    if (itensCSVFiltrados.length > 0) {
      btnExpandir.classList.remove('hidden');
      btnExpandir.textContent = AppState.expandirItensCSVTabela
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

    outrosItens.forEach(item => {
      linhasHTML.push(this.gerarLinhaTabelaHTML(item));
    });

    if (itensCSVFiltrados.length > 0) {
      const deveExpandir = AppState.expandirItensCSVTabela
        || AppState.filtroRapidoAtivo === 'csv'
        || Boolean(AppState.filtroCategoriaAtiva)
        || Boolean(String(AppState.termoBusca || '').trim());

      if (!deveExpandir) {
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
          const cartaoEsc = Utils.escapeHTML(cartao);

          linhasHTML.push(`
            <tr class="bg-purple-50/50 dark:bg-purple-900/10 hover:bg-purple-50 dark:hover:bg-purple-900/20 transition">
              <td class="py-3 px-4">
                <button type="button" data-action="toggle-bloco-csv" data-cartao="${cartaoEsc}" data-pago="${!todosPagos}" class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${todosPagos ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300' : 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300'}">
                  ${todosPagos ? '✓ Pago' : '⏳ Pendente'}
                </button>
              </td>
              <td class="py-3 px-4 font-semibold">
                Fatura ${cartaoEsc} (CSV Importado)
                <span class="block text-[11px] font-normal text-slate-500 dark:text-slate-400">
                  ${listaCartao.length} compras • <button type="button" data-action="expandir-csv" class="text-purple-600 dark:text-purple-400 underline font-medium">ver detalhamento</button>
                  ${somaTerceiros > 0 ? `• abatido ${Utils.formatarMoeda(somaTerceiros)} de terceiros` : ''}
                </span>
              </td>
              <td class="py-3 px-4"><span class="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300">Múltiplas Categorias</span></td>
              <td class="py-3 px-4 text-slate-500 dark:text-slate-400">${cartaoEsc}</td>
              <td class="py-3 px-4 text-xs font-medium text-purple-600 dark:text-purple-400">Fatura CSV</td>
              <td class="py-3 px-4 text-right font-bold text-rose-600 dark:text-rose-400">- ${Utils.formatarMoeda(somaLiquida)}</td>
              <td class="py-3 px-4 text-center whitespace-nowrap">
                <button type="button" data-action="remover-csv-cartao" data-cartao="${cartaoEsc}" class="text-rose-600 dark:text-rose-400 hover:underline text-xs font-semibold">Limpar CSV</button>
              </td>
            </tr>
          `);
        });
      } else {
        itensCSVFiltrados.forEach(item => {
          linhasHTML.push(this.gerarLinhaTabelaHTML(item));
        });
      }
    }

    tbody.innerHTML = linhasHTML.join('');
  },

  gerarLinhaTabelaHTML(item) {
    let textoFreq = item.importadoCSV ? `CSV (${Utils.escapeHTML(item.dataCompra || '')})` : 'Única';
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

    const todasCategorias = Array.from(new Set([...StorageService.CATEGORIAS_PADRAO, item.categoria]));
    const optionsCat = todasCategorias.map(cat =>
      `<option value="${Utils.escapeHTML(cat)}" ${item.categoria === cat ? 'selected' : ''}>${Utils.escapeHTML(cat)}</option>`
    ).join('');

    const statusBtn = item.natureza === 'receita'
      ? `<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">Recebido</span>`
      : `<button type="button" data-action="abrir-pagamento" data-id="${item.id}" title="Clique para marcar como Pago ou ajustar o valor real deste mês" class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold transition ${item.pagoNoMes ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300' : 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300 hover:ring-2 hover:ring-amber-400'}">
          ${item.pagoNoMes ? '✓ Pago' : '⏳ Pendente'}
        </button>`;

    return `
      <tr class="hover:bg-slate-50 dark:hover:bg-slate-700/40 transition ${item.terceiroNoCartao ? 'bg-teal-50/40 dark:bg-teal-900/10' : ''}">
        <td class="py-2.5 px-4 whitespace-nowrap">${statusBtn}</td>
        <td class="py-2.5 px-4 font-medium">
          ${Utils.escapeHTML(item.descricao)}
          ${item.terceiroNoCartao ? '<span class="ml-1.5 px-1.5 py-0.5 text-[10px] font-bold rounded bg-teal-100 text-teal-800 dark:bg-teal-900 dark:text-teal-200">Terceiro (Abate)</span>' : ''}
          ${valorFoiAjustado ? `<span class="block text-[10px] text-slate-400">Previsto: ${Utils.formatarMoeda(item.valor)}</span>` : ''}
        </td>
        <td class="py-2.5 px-4">
          ${item.natureza === 'receita'
            ? '<span class="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">Salário &amp; Entradas</span>'
            : `<select data-action="alterar-categoria" data-id="${item.id}" class="px-2 py-1 text-xs rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700 font-medium focus:outline-none focus:ring-1 focus:ring-indigo-500">${optionsCat}</select>`
          }
        </td>
        <td class="py-2.5 px-4 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">${Utils.escapeHTML(item.origem)}</td>
        <td class="py-2.5 px-4 text-xs font-medium text-indigo-600 dark:text-indigo-400 whitespace-nowrap">${textoFreq}</td>
        <td class="py-2.5 px-4 text-right font-bold ${corValor} whitespace-nowrap">${sinal} ${Utils.formatarMoeda(valorAbs)}</td>
        <td class="py-2.5 px-4 text-center whitespace-nowrap space-x-2">
          ${item.importadoCSV ? `<button type="button" data-action="toggle-terceiro-csv" data-id="${item.id}" class="text-teal-600 dark:text-teal-400 hover:underline text-xs font-semibold" title="Marcar ou desmarcar como compra de terceiro">${item.terceiroNoCartao ? 'Meu gasto' : 'É de terceiro'}</button>` : ''}
          ${item.recorrencia !== 'unica' ? `<button type="button" data-action="encerrar-recorrencia" data-id="${item.id}" class="text-amber-600 dark:text-amber-400 hover:underline text-xs font-semibold">Encerrar</button>` : ''}
          <button type="button" data-action="excluir-lancamento" data-id="${item.id}" class="text-rose-600 dark:text-rose-400 hover:underline text-xs font-semibold">Excluir</button>
        </td>
      </tr>
    `;
  }
};
