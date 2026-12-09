/**
 * Motor Financeiro: Recorrências, Status Mensal, Abatimentos e Consolidação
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
        // Ordena por dia de vencimento/compra, mantendo sem data ao final
        const diaA = a.diaVencimento || (a.dataCompra ? parseInt(a.dataCompra.slice(-2), 10) : 99);
        const diaB = b.diaVencimento || (b.dataCompra ? parseInt(b.dataCompra.slice(-2), 10) : 99);
        if (diaA !== diaB) return diaA - diaB;
        return a.id - b.id;
      });
  },

  calcularResumoMensal(ativos) {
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

    const mapaCategorias = {};

    ativos.forEach(item => {
      const val = item.valorNoMes;

      if (item.natureza === 'receita') {
        totalReceitas += val;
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

    const totalCartoesLiquido = Math.max(0, Utils.arredondarMoeda(totalCartoesBruto - abatimentoTerceirosCartao));
    const custoRealMes = Utils.arredondarMoeda(totalCartoesLiquido + totalEmprestimos + totalCasa + terceirosAPagar);
    const sobraReal = Utils.arredondarMoeda(totalReceitas - custoRealMes);
    const saldoTerceirosLiquido = Utils.arredondarMoeda(terceirosAPagar - abatimentoTerceirosCartao);
    const percentualComprometido = totalReceitas > 0
      ? Math.min(100, Math.round((custoRealMes / totalReceitas) * 100))
      : (custoRealMes > 0 ? 100 : 0);

    return {
      totalReceitas: Utils.arredondarMoeda(totalReceitas),
      totalCartoesBruto: Utils.arredondarMoeda(totalCartoesBruto),
      abatimentoTerceirosCartao: Utils.arredondarMoeda(abatimentoTerceirosCartao),
      totalCartoesLiquido,
      totalEmprestimos: Utils.arredondarMoeda(totalEmprestimos),
      totalCasa: Utils.arredondarMoeda(totalCasa),
      terceirosAPagar: Utils.arredondarMoeda(terceirosAPagar),
      saldoTerceirosLiquido,
      custoRealMes,
      sobraReal,
      totalFaltaPagar: Utils.arredondarMoeda(totalFaltaPagar),
      totalJaPago: Utils.arredondarMoeda(totalJaPago),
      qtdPendentes,
      qtdCartoes,
      qtdEmprestimos,
      qtdCasa,
      qtdTerceiros,
      percentualComprometido,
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
