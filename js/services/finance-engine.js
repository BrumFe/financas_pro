/**
 * Motor Financeiro Puro: Recorrências, Holerite & Piso Conservador, Blindagem Raio-X e Consolidação
 */
const FinanceEngine = {
  obterStatusNoMes(item, mesAlvo) {
    const reg = (item.pagamentosPorMes && item.pagamentosPorMes[mesAlvo]) || null;
    const pago = reg ? Boolean(reg.pago) : false;
    const valorEfetivo = (reg && typeof reg.valorPago === 'number' && !isNaN(reg.valorPago))
      ? reg.valorPago
      : item.valor;
    return { pago, valorEfetivo };
  },

  obterReceitaHoleriteDoMes(mesAlvo, contexto = AppState) {
    const holerites = contexto.holeritesMensais || {};
    const piso = Utils.arredondarMoeda(contexto.pisoConservador);
    const holerite = holerites[mesAlvo];

    if (holerite && typeof holerite.liquidoTotal === 'number') {
      return {
        possuiHoleriteFechado: true,
        valorHolerite: Utils.arredondarMoeda(holerite.liquidoTotal),
        detalhes: holerite
      };
    }
    return {
      possuiHoleriteFechado: false,
      valorHolerite: piso,
      detalhes: null
    };
  },

  obterUltimoHoleriteAnterior(mesAlvo, contexto = AppState) {
    const holerites = contexto.holeritesMensais || {};
    const idxAlvo = Utils.mesParaIndice(mesAlvo);
    const mesesOrdenados = Object.keys(holerites)
      .filter(m => Utils.mesParaIndice(m) < idxAlvo)
      .sort((a, b) => Utils.mesParaIndice(b) - Utils.mesParaIndice(a));

    if (mesesOrdenados.length > 0) {
      return {
        mesOrigem: mesesOrdenados[0],
        dados: holerites[mesesOrdenados[0]]
      };
    }
    return null;
  },

  obterResumoSazonalAnual(anoAlvo, contexto = AppState) {
    const sazonais = contexto.ganhosSazonais || {};
    const reg = sazonais[anoAlvo] || {};
    const decimoTerceiro = Utils.arredondarMoeda(reg.decimoTerceiro || 0);
    const plrBonus = Utils.arredondarMoeda(reg.plrBonus || 0);
    const feriasOutros = Utils.arredondarMoeda(reg.feriasOutros || 0);
    const totalAnual = Utils.arredondarMoeda(decimoTerceiro + plrBonus + feriasOutros);

    return {
      ano: anoAlvo,
      decimoTerceiro,
      plrBonus,
      feriasOutros,
      totalAnual
    };
  },

  obterItensDoMes(lancamentos, mesAlvo) {
    const idxAlvo = Utils.mesParaIndice(mesAlvo);

    return lancamentos
      .filter(item => {
        const idxInicio = Utils.mesParaIndice(item.mesInicio);
        const idxFim = item.mesFim ? Utils.mesParaIndice(item.mesFim) : Infinity;
        return idxAlvo >= idxInicio && idxAlvo <= idxFim;
      })
      .map(item => {
        const parcelaAtual = (idxAlvo - Utils.mesParaIndice(item.mesInicio)) + 1;
        const { pago, valorEfetivo } = this.obterStatusNoMes(item, mesAlvo);
        return {
          ...item,
          parcelaAtual,
          pagoNoMes: pago,
          valorNoMes: valorEfetivo
        };
      })
      .sort((a, b) => {
        const diaA = a.diaVencimento || Utils.extrairDiaData(a.dataCompra);
        const diaB = b.diaVencimento || Utils.extrairDiaData(b.dataCompra);
        if (diaA !== diaB) return diaA - diaB;
        return a.id - b.id;
      });
  },

  calcularResumoMensal(ativos, mesAlvo = AppState.mesSelecionado, contexto = AppState) {
    const infoHolerite = this.obterReceitaHoleriteDoMes(mesAlvo, contexto);
    const pisoGarantido = Utils.arredondarMoeda(contexto.pisoConservador);

    let receitasAvulsas = 0;
    let totalCartoesBruto = 0;
    let abatimentoTerceirosCartao = 0;
    let faltaReceberTerceiros = 0;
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

    const mapaCategorias = {};

    ativos.forEach(item => {
      const val = item.valorNoMes;

      if (item.natureza === 'receita') {
        receitasAvulsas += val;
        return;
      }

      // Isola compras de terceiros no cartão antes de contabilizar o que sai do seu bolso
      if (item.natureza === 'terceiro_no_meu_cartao' || item.terceiroNoCartao) {
        totalCartoesBruto += val;
        abatimentoTerceirosCartao += val;
        if (!item.pagoNoMes && val > 0) {
          faltaReceberTerceiros += val;
        }
        qtdTerceiros++;
        return;
      }

      // Contabiliza apenas o que realmente sai do seu orçamento mensal
      if (item.pagoNoMes) {
        totalJaPago += Math.max(0, val);
      } else {
        totalFaltaPagar += Math.max(0, val);
        if (val > 0) qtdPendentes++;
      }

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

      const cat = item.categoria || 'Outros Gastos';
      if (!mapaCategorias[cat]) {
        mapaCategorias[cat] = { total: 0, qtd: 0 };
      }
      mapaCategorias[cat].total += val;
      mapaCategorias[cat].qtd += 1;
    });

    const totalReceitas = Utils.arredondarMoeda(infoHolerite.valorHolerite + receitasAvulsas);
    const totalCartoesLiquido = Math.max(0, Utils.arredondarMoeda(totalCartoesBruto - abatimentoTerceirosCartao));
    const custoRealMes = Utils.arredondarMoeda(totalCartoesLiquido + totalEmprestimos + totalCasa + terceirosAPagar);
    const sobraReal = Utils.arredondarMoeda(totalReceitas - custoRealMes);
    const sobraSobrePiso = Utils.arredondarMoeda(pisoGarantido - custoRealMes);
    const saldoTerceirosLiquido = Utils.arredondarMoeda(terceirosAPagar - abatimentoTerceirosCartao);

    // Blindagem no Raio-X: comprometimento calculado diretamente sobre o Piso Conservador garantido
    const percentualComprometidoPiso = pisoGarantido > 0
      ? Math.round((custoRealMes / pisoGarantido) * 100)
      : (custoRealMes > 0 ? 100 : 0);

    const percentualComprometidoTotal = totalReceitas > 0
      ? Math.round((custoRealMes / totalReceitas) * 100)
      : (custoRealMes > 0 ? 100 : 0);

    return {
      totalReceitas,
      receitasAvulsas: Utils.arredondarMoeda(receitasAvulsas),
      infoHolerite,
      pisoGarantido,
      totalCartoesBruto: Utils.arredondarMoeda(totalCartoesBruto),
      abatimentoTerceirosCartao: Utils.arredondarMoeda(abatimentoTerceirosCartao),
      faltaReceberTerceiros: Utils.arredondarMoeda(faltaReceberTerceiros),
      totalCartoesLiquido,
      totalEmprestimos: Utils.arredondarMoeda(totalEmprestimos),
      totalCasa: Utils.arredondarMoeda(totalCasa),
      terceirosAPagar: Utils.arredondarMoeda(terceirosAPagar),
      saldoTerceirosLiquido,
      custoRealMes,
      sobraReal,
      sobraSobrePiso,
      totalFaltaPagar: Utils.arredondarMoeda(totalFaltaPagar),
      totalJaPago: Utils.arredondarMoeda(totalJaPago),
      qtdPendentes,
      qtdCartoes,
      qtdEmprestimos,
      qtdCasa,
      qtdTerceiros,
      percentualComprometidoPiso,
      percentualComprometidoTotal,
      mapaCategorias
    };
  },

  filtrarItens(ativos, { filtroBloco, filtroCategoria, filtroRapido, termoBusca }) {
    const buscaLower = String(termoBusca || '').trim().toLowerCase();

    return ativos.filter(item => {
      if (buscaLower) {
        const descMatch = String(item.descricao || '').toLowerCase().includes(buscaLower);
        const origMatch = String(item.origem || '').toLowerCase().includes(buscaLower);
        const catMatch = String(item.categoria || '').toLowerCase().includes(buscaLower);
        if (!descMatch && !origMatch && !catMatch) return false;
      }

      if (filtroBloco && filtroBloco !== 'Todos') {
        if (filtroBloco === 'Terceiros') {
          if (!(item.tipoConta === 'Terceiros' || item.natureza === 'terceiro_no_meu_cartao' || item.terceiroNoCartao)) {
            return false;
          }
        } else if (item.tipoConta !== filtroBloco) {
          return false;
        }
      }

      if (filtroCategoria && item.categoria !== filtroCategoria) {
        return false;
      }

      if (filtroRapido === 'pendentes') {
        if (item.natureza === 'receita' || item.pagoNoMes) return false;
      } else if (filtroRapido === 'fixas_parcelas') {
        if (item.recorrencia === 'unica') return false;
      } else if (filtroRapido === 'csv') {
        if (!item.importadoCSV) return false;
      } else if (filtroRapido === 'terceiros') {
        if (!(item.tipoConta === 'Terceiros' || item.natureza === 'terceiro_no_meu_cartao' || item.terceiroNoCartao)) {
          return false;
        }
      }

      return true;
    });
  }
};
