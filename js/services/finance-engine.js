/**
 * Motor Financeiro: Recorrências, Holerite & Piso Conservador, Blindagem Raio-X e Consolidação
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

  obterReceitaHoleriteDoMes(mesAlvo) {
    const holerite = AppState.holeritesMensais[mesAlvo];
    if (holerite && typeof holerite.liquidoTotal === 'number') {
      return {
        possuiHoleriteFechado: true,
        valorHolerite: Utils.arredondarMoeda(holerite.liquidoTotal),
        detalhes: holerite
      };
    }
    return {
      possuiHoleriteFechado: false,
      valorHolerite: Utils.arredondarMoeda(AppState.pisoConservador),
      detalhes: null
    };
  },

  obterUltimoHoleriteAnterior(mesAlvo) {
    const idxAlvo = Utils.mesParaIndice(mesAlvo);
    const mesesOrdenados = Object.keys(AppState.holeritesMensais)
      .filter(m => Utils.mesParaIndice(m) < idxAlvo)
      .sort((a, b) => Utils.mesParaIndice(b) - Utils.mesParaIndice(a));

    if (mesesOrdenados.length > 0) {
      return {
        mesOrigem: mesesOrdenados[0],
        dados: AppState.holeritesMensais[mesesOrdenados[0]]
      };
    }
    return null;
  },

  obterResumoSazonalAnual(anoAlvo) {
    const reg = AppState.ganhosSazonais[anoAlvo] || {};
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
        const diaA = a.diaVencimento || (a.dataCompra ? parseInt(a.dataCompra.slice(-2), 10) : 99);
        const diaB = b.diaVencimento || (b.dataCompra ? parseInt(b.dataCompra.slice(-2), 10) : 99);
        if (diaA !== diaB) return diaA - diaB;
        return a.id - b.id;
      });
  },

  calcularResumoMensal(ativos, mesAlvo = AppState.mesSelecionado) {
    const infoHolerite = this.obterReceitaHoleriteDoMes(mesAlvo);
    const pisoGarantido = Utils.arredondarMoeda(AppState.pisoConservador);

    let receitasAvulsas = 0;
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

    const mapaCategorias = {};

    ativos.forEach(item => {
      const val = item.valorNoMes;

      if (item.natureza === 'receita') {
        receitasAvulsas += val;
        return;
      }

      if (item.pagoNoMes) {
        totalJaPago += Math.max(0, val);
      } else {
        totalFaltaPagar += Math.max(0, val);
        if (val > 0) qtdPendentes++;
      }

      if (item.natureza === 'terceiro_no_meu_cartao' || item.terceiroNoCartao) {
        if (item.terceiroNoCartao) {
          totalCartoesBruto += val;
        }
        abatimentoTerceirosCartao += val;
        qtdTerceiros++;
        return;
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

  filtrarItens(ativos, { filtroBloco, filtroCategoria, filtroRapido }) {
    return ativos.filter(item => {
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
