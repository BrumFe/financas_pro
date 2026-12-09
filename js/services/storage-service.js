/**
 * Camada de Persistência Local (localStorage), Migração de Dados e Backup JSON
 */
const StorageService = {
  KEYS: {
    LANCAMENTOS: 'financas_pro_lancamentos_v4',
    ULTIMO_MES: 'financas_pro_ultimo_mes_v4',
    REGRAS_CSV: 'financas_pro_regras_csv_v4',
    TEMA: 'financas_pro_tema_v4'
  },

  MES_INICIAL_PADRAO: '2027-01',

  CATEGORIAS_PADRAO: [
    'Casa & Contas Fixas',
    'Transporte & Mobilidade',
    'Alimentação & Delivery',
    'Supermercado',
    'Assinaturas & Serviços',
    'Farmácia & Saúde',
    'Compras Parceladas',
    'Empréstimos & Crédito',
    'Lazer & Outros',
    'Terceiros',
    'Outros Gastos'
  ],

  REGRAS_CSV_PADRAO: [
    { palavra: 'uber', categoria: 'Transporte & Mobilidade' },
    { palavra: '99', categoria: 'Transporte & Mobilidade' },
    { palavra: 'whoosh', categoria: 'Transporte & Mobilidade' },
    { palavra: 'patinetes', categoria: 'Transporte & Mobilidade' },
    { palavra: 'ifood', categoria: 'Alimentação & Delivery' },
    { palavra: 'fresgo', categoria: 'Alimentação & Delivery' },
    { palavra: 'mercado', categoria: 'Supermercado' },
    { palavra: 'carrefour', categoria: 'Supermercado' },
    { palavra: 'assai', categoria: 'Supermercado' },
    { palavra: 'drogaria', categoria: 'Farmácia & Saúde' },
    { palavra: 'farmacia', categoria: 'Farmácia & Saúde' },
    { palavra: 'parcela', categoria: 'Compras Parceladas' },
    { palavra: 'netflix', categoria: 'Assinaturas & Serviços' },
    { palavra: 'spotify', categoria: 'Assinaturas & Serviços' }
  ],

  obterLancamentos() {
    try {
      const raw = localStorage.getItem(this.KEYS.LANCAMENTOS);
      const lista = raw ? JSON.parse(raw) : [];
      return this.migrarLancamentos(lista);
    } catch (e) {
      console.error('Erro ao ler lançamentos do localStorage:', e);
      return [];
    }
  },

  migrarLancamentos(lista) {
    if (!Array.isArray(lista)) return [];
    return lista.map(item => {
      let categoria = item.categoria;
      if (!categoria) {
        if (item.natureza === 'receita') categoria = 'Salário & Entradas';
        else if (item.tipoConta === 'Casa & Apê') categoria = 'Casa & Contas Fixas';
        else if (item.tipoConta === 'Empréstimos') categoria = 'Empréstimos & Crédito';
        else if (item.tipoConta === 'Terceiros' || item.natureza === 'terceiro_no_meu_cartao') categoria = 'Terceiros';
        else categoria = 'Outros Gastos';
      }
      return {
        ...item,
        valor: Number(item.valor) || 0,
        categoria,
        diaVencimento: item.diaVencimento || null,
        pagamentosPorMes: item.pagamentosPorMes && typeof item.pagamentosPorMes === 'object' ? item.pagamentosPorMes : {}
      };
    });
  },

  salvarLancamentos(lista) {
    localStorage.setItem(this.KEYS.LANCAMENTOS, JSON.stringify(lista));
  },

  obterUltimoMes() {
    return localStorage.getItem(this.KEYS.ULTIMO_MES) || this.MES_INICIAL_PADRAO;
  },

  salvarUltimoMes(mes) {
    if (mes) {
      localStorage.setItem(this.KEYS.ULTIMO_MES, mes);
    }
  },

  obterRegrasCSV() {
    try {
      const raw = localStorage.getItem(this.KEYS.REGRAS_CSV);
      if (!raw) return [...this.REGRAS_CSV_PADRAO];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [...this.REGRAS_CSV_PADRAO];
    } catch {
      return [...this.REGRAS_CSV_PADRAO];
    }
  },

  salvarRegrasCSV(regras) {
    localStorage.setItem(this.KEYS.REGRAS_CSV, JSON.stringify(regras));
  },

  obterTema() {
    return localStorage.getItem(this.KEYS.TEMA) || 'light';
  },

  salvarTema(tema) {
    localStorage.setItem(this.KEYS.TEMA, tema);
  },

  obterDadosExemplo() {
    return [
      {
        id: 101,
        natureza: 'receita',
        descricao: 'Salário Mensal',
        valor: 4100.00,
        tipoConta: 'Receita',
        categoria: 'Salário & Entradas',
        origem: 'Débito / Pix',
        mesInicio: '2027-01',
        recorrencia: 'fixa',
        qtdParcelas: null,
        mesFim: null,
        diaVencimento: 5,
        pagamentosPorMes: { '2027-01': { pago: true, valorPago: 4100.00 } }
      },
      {
        id: 102,
        natureza: 'despesa',
        descricao: 'Parcela Apartamento',
        valor: 1384.01,
        tipoConta: 'Casa & Apê',
        categoria: 'Casa & Contas Fixas',
        origem: 'Débito / Pix',
        mesInicio: '2027-01',
        recorrencia: 'fixa',
        qtdParcelas: null,
        mesFim: null,
        diaVencimento: 10,
        pagamentosPorMes: { '2027-01': { pago: true, valorPago: 1384.01 } }
      },
      {
        id: 103,
        natureza: 'despesa',
        descricao: 'Conta de Luz (Enel)',
        valor: 185.00,
        tipoConta: 'Casa & Apê',
        categoria: 'Casa & Contas Fixas',
        origem: 'Débito / Pix',
        mesInicio: '2027-01',
        recorrencia: 'fixa',
        qtdParcelas: null,
        mesFim: null,
        diaVencimento: 15,
        pagamentosPorMes: {}
      },
      {
        id: 104,
        natureza: 'despesa',
        descricao: 'Internet Fibra + Água',
        valor: 195.00,
        tipoConta: 'Casa & Apê',
        categoria: 'Casa & Contas Fixas',
        origem: 'Débito / Pix',
        mesInicio: '2027-01',
        recorrencia: 'fixa',
        qtdParcelas: null,
        mesFim: null,
        diaVencimento: 20,
        pagamentosPorMes: {}
      },
      {
        id: 105,
        natureza: 'despesa',
        descricao: 'Seguro (Cartão do Pai)',
        valor: 134.00,
        tipoConta: 'Terceiros',
        categoria: 'Terceiros',
        origem: 'Cartão do Pai',
        mesInicio: '2027-01',
        recorrencia: 'parcelada',
        qtdParcelas: 10,
        mesFim: '2027-10',
        diaVencimento: 12,
        pagamentosPorMes: {}
      }
    ];
  }
};
