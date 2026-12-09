/**
 * Serviço de Análise e Importação de Faturas CSV (RFC-4180)
 * - Suporta separadores vírgula ou ponto-e-vírgula e valores entre aspas ("39,19", "- 1.715,54")
 * - Ignora "Pagamento recebido", abate estornos e evita duplicidades no mesmo mês/cartão
 */
const CsvService = {
  _correspondeTermo(textoLower, palavra) {
    const termo = String(palavra || '').trim().toLowerCase();
    if (!termo) return false;
    // Para termos curtos ou puramente numéricos (ex: '99'), exige palavra inteira para evitar falsos positivos
    if (termo.length <= 3 || /^\d+$/.test(termo)) {
      const regex = new RegExp(`\\b${Utils.escaparRegex(termo)}\\b`, 'i');
      return regex.test(textoLower);
    }
    return textoLower.includes(termo);
  },

  classificarDescricao(titulo, regras) {
    const lower = String(titulo || '').toLowerCase();
    for (const regra of regras) {
      if (this._correspondeTermo(lower, regra.palavra)) {
        return regra.categoria;
      }
    }
    return 'Outros Gastos';
  },

  extrairPalavraChaveSugerida(descricao) {
    const limpo = String(descricao || '')
      .toLowerCase()
      .replace(/^(pg \*|mp \*|uber \*|ifood \*|pag\*|mercadopago\*)/i, '')
      .replace(/\s*-\s*parcela\s*\d+\/\d+/i, '')
      .replace(/[^a-záéíóúãõâêîôûç0-9\s]/gi, ' ')
      .trim();

    const palavras = limpo.split(/\s+/).filter(p => p.length >= 3);
    return palavras.slice(0, 2).join(' ') || limpo;
  },

  splitLinhaComAspas(linha, separador) {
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
  },

  converterValorMoeda(raw) {
    let limpo = String(raw ?? '')
      .replace(/^"|"$/g, '')
      .replace(/R\$/gi, '')
      .replace(/\s+/g, '')
      .trim();

    if (limpo.includes(',')) {
      limpo = limpo.replace(/\./g, '').replace(',', '.');
    }
    return parseFloat(limpo);
  },

  parseTextoCSV(texto) {
    const linhas = String(texto || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const itens = [];

    linhas.forEach((linha, idx) => {
      const lower = linha.toLowerCase();
      if (idx === 0 && (lower.includes('amount') || lower.includes('valor') || lower.includes('title') || lower.includes('descri'))) {
        return;
      }

      const separador = linha.includes(';') ? ';' : ',';
      const colunas = this.splitLinhaComAspas(linha, separador);

      if (colunas.length >= 3) {
        const data = colunas[0];
        const valorNum = this.converterValorMoeda(colunas[colunas.length - 1]);
        const titulo = colunas.slice(1, colunas.length - 1).join(' - ').replace(/^"|"$/g, '');

        if (!isNaN(valorNum) && valorNum !== 0 && titulo) {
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
  },

  _gerarAssinatura(data, titulo, valor) {
    return `${String(data || '').trim()}|${String(titulo || '').trim().toLowerCase()}|${Utils.arredondarMoeda(valor)}`;
  },

  importarParaEstado(itensBrutos, { mesAlvo, origemCartao, modoImportacao }) {
    if (!Array.isArray(itensBrutos) || itensBrutos.length === 0) {
      return { ok: false, mensagem: 'Nenhum lançamento válido encontrado no CSV. Verifique o formato (date,title,amount).' };
    }

    if (modoImportacao === 'substituir') {
      AppState.lancamentos = AppState.lancamentos.filter(
        l => !(l.mesInicio === mesAlvo && l.origem === origemCartao && l.importadoCSV === true)
      );
    }

    // Mapeia assinaturas já existentes no mês/cartão para evitar duplicar compras em importação incremental
    const assinaturasExistentes = new Set(
      AppState.lancamentos
        .filter(l => l.mesInicio === mesAlvo && l.origem === origemCartao && l.importadoCSV === true)
        .map(l => this._gerarAssinatura(l.dataCompra, l.descricao, l.valor))
    );

    let totalLiquido = 0;
    let totalEstornos = 0;
    let qtdIgnorados = 0;
    let qtdDuplicados = 0;
    let qtdImportados = 0;
    const baseId = Date.now();

    itensBrutos.forEach((item, idx) => {
      if (item.isPagamentoFatura) {
        qtdIgnorados++;
        return;
      }

      const assinatura = this._gerarAssinatura(item.data, item.titulo, item.valor);
      if (assinaturasExistentes.has(assinatura)) {
        qtdDuplicados++;
        return;
      }
      assinaturasExistentes.add(assinatura);

      const categoria = this.classificarDescricao(item.titulo, AppState.regrasCSV);
      totalLiquido += item.valor;
      if (item.valor < 0) {
        totalEstornos += Math.abs(item.valor);
      }

      AppState.lancamentos.push({
        id: baseId + idx + 1,
        natureza: 'despesa',
        descricao: item.titulo,
        valor: item.valor,
        tipoConta: 'Cartões',
        categoria,
        categoriaManual: false,
        origem: origemCartao,
        mesInicio: mesAlvo,
        recorrencia: 'unica',
        qtdParcelas: null,
        mesFim: mesAlvo,
        importadoCSV: true,
        dataCompra: item.data,
        terceiroNoCartao: false,
        pagamentosPorMes: {}
      });
      qtdImportados++;
    });

    totalLiquido = Utils.arredondarMoeda(totalLiquido);
    totalEstornos = Utils.arredondarMoeda(totalEstornos);
    AppState.persistirLancamentos();

    const detalhes = [
      `${qtdImportados} itens importados para ${origemCartao} (${Utils.formatarMoeda(totalLiquido)} líquido)`
    ];
    if (totalEstornos > 0) detalhes.push(`estornos abatidos: -${Utils.formatarMoeda(totalEstornos)}`);
    if (qtdIgnorados > 0) detalhes.push(`${qtdIgnorados} pgto(s) anterior(es) ignorado(s)`);
    if (qtdDuplicados > 0) detalhes.push(`${qtdDuplicados} duplicado(s) ignorado(s)`);

    return {
      ok: true,
      resumoTexto: detalhes.join(' • ')
    };
  },

  salvarRegra(palavra, categoria) {
    const termo = String(palavra || '').trim().toLowerCase();
    const cat = String(categoria || '').trim();
    if (!termo || !cat) return;

    const existente = AppState.regrasCSV.find(r => r.palavra === termo);
    if (existente) {
      existente.categoria = cat;
    } else {
      AppState.regrasCSV.push({ palavra: termo, categoria: cat });
    }
    AppState.persistirRegrasCSV();

    // Aplica retroativamente no mês selecionado apenas nos itens que não foram editados manualmente
    AppState.lancamentos.forEach(item => {
      if (
        item.importadoCSV &&
        !item.categoriaManual &&
        item.mesInicio === AppState.mesSelecionado &&
        this._correspondeTermo(item.descricao.toLowerCase(), termo)
      ) {
        item.categoria = cat;
      }
    });
    AppState.persistirLancamentos();
  },

  removerRegra(index) {
    if (index >= 0 && index < AppState.regrasCSV.length) {
      AppState.regrasCSV.splice(index, 1);
      AppState.persistirRegrasCSV();
    }
  },
  
  _escaparCampoCSV(valor) {
    const texto = String(valor ?? '').replace(/"/g, '""');
    if (texto.includes(';') || texto.includes('"') || texto.includes('\n')) {
      return `"${texto}"`;
    }
    return texto;
  },

  _formatarNumeroCSV(valor) {
    const num = Number(valor) || 0;
    return num.toFixed(2).replace('.', ',');
  },

  exportarLancamentosCSV(itens, mesSelecionado) {
    if (!Array.isArray(itens) || itens.length === 0) {
      return { ok: false, mensagem: 'Não há lançamentos visíveis nos filtros atuais para exportar.' };
    }

    const cabecalho = [
      'Competência',
      'Data / Vencimento',
      'Descrição',
      'Categoria',
      'Bloco / Tipo',
      'Origem / Cartão',
      'Recorrência / Parcela',
      'Status',
      'Terceiro no Cartão',
      'Valor Previsto (R$)',
      'Valor Pago (R$)'
    ];

    const linhas = itens.map(item => {
      let dataOuDia = '-';
      if (item.importadoCSV && item.dataCompra) {
        dataOuDia = item.dataCompra;
      } else if (item.diaVencimento) {
        dataOuDia = `Dia ${String(item.diaVencimento).padStart(2, '0')}`;
      }

      let recorrenciaTexto = item.importadoCSV ? 'Fatura CSV' : 'Única';
      if (item.recorrencia === 'fixa') {
        recorrenciaTexto = 'Fixa mensal';
      } else if (item.recorrencia === 'parcelada') {
        recorrenciaTexto = `Parcela ${item.parcelaAtual || 1}/${item.qtdParcelas || 1}`;
      }

      const statusTexto = item.pagoNoMes ? 'Pago' : 'Pendente';
      const terceiroTexto = (item.terceiroNoCartao || item.tipoConta === 'Terceiros') ? 'Sim' : 'Não';
      const valorPrevisto = this._formatarNumeroCSV(item.valor);
      const valorPago = item.pagoNoMes ? this._formatarNumeroCSV(item.valorNoMes) : '0,00';

      return [
        mesSelecionado,
        dataOuDia,
        item.descricao || '',
        item.categoria || 'Outros Gastos',
        item.tipoConta || '',
        item.origem || '',
        recorrenciaTexto,
        statusTexto,
        terceiroTexto,
        valorPrevisto,
        valorPago
      ]
        .map(campo => this._escaparCampoCSV(campo))
        .join(';');
    });

    const conteudoCSV = '\uFEFF' + [cabecalho.join(';'), ...linhas].join('\r\n');
    const blob = new Blob([conteudoCSV], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = `financas-pro-${mesSelecionado}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    return { ok: true, quantidade: itens.length };
  },
};
