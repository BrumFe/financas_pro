/**
 * Módulo de Persistência Local (localStorage) e Backup JSON
 */
const StorageService = {
  KEYS: {
    LANCAMENTOS: 'financas_pro_lancamentos_v4',
    ULTIMO_MES: 'financas_pro_ultimo_mes_v4',
    REGRAS_CSV: 'financas_pro_regras_csv_v4',
    TEMA: 'financas_pro_tema_v4'
  },

  MES_INICIAL_PADRAO: '2027-01',

  obterLancamentos() {
    try {
      const raw = localStorage.getItem(this.KEYS.LANCAMENTOS);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      console.error('Erro ao ler lançamentos:', e);
      return [];
    }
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
    const padrao = [
      { palavra: 'uber', categoria: 'Transporte & Mobilidade' },
      { palavra: '99', categoria: 'Transporte & Mobilidade' },
      { palavra: 'whoosh', categoria: 'Transporte & Mobilidade' },
      { palavra: 'patinetes', categoria: 'Transporte & Mobilidade' },
      { palavra: 'ifood', categoria: 'Alimentação & Delivery' },
      { palavra: 'fresgo', categoria: 'Alimentação & Delivery' },
      { palavra: 'mercado', categoria: 'Alimentação & Delivery' },
      { palavra: 'drogaria', categoria: 'Farmácia & Saúde' },
      { palavra: 'farmacia', categoria: 'Farmácia & Saúde' },
      { palavra: 'parcela', categoria: 'Compras Parceladas' },
      { palavra: 'netflix', categoria: 'Assinaturas' },
      { palavra: 'spotify', categoria: 'Assinaturas' }
    ];
    try {
      const raw = localStorage.getItem(this.KEYS.REGRAS_CSV);
      return raw ? JSON.parse(raw) : padrao;
    } catch {
      return padrao;
    }
  },

  salvarRegrasCSV(regras) {
    localStorage.setItem(this.KEYS.REGRAS_CSV, JSON.stringify(regras));
  },

  obterDadosExemplo() {
    return [
      {
        id: 101,
        natureza: 'receita',
        descricao: 'Salário Mensal',
        valor: 4100.00,
        tipoConta: 'Receita',
        origem: 'Débito / Pix',
        mesInicio: '2027-01',
        recorrencia: 'fixa',
        qtdParcelas: null,
        mesFim: null
      },
      {
        id: 102,
        natureza: 'despesa',
        descricao: 'Fatura Cartão Nubank',
        valor: 1533.06,
        tipoConta: 'Cartões',
        origem: 'Nubank',
        mesInicio: '2027-01',
        recorrencia: 'unica',
        qtdParcelas: null,
        mesFim: '2027-01'
      },
      {
        id: 103,
        natureza: 'despesa',
        descricao: 'Parcela Apartamento',
        valor: 1384.01,
        tipoConta: 'Casa & Apê',
        origem: 'Débito / Pix',
        mesInicio: '2027-01',
        recorrencia: 'fixa',
        qtdParcelas: null,
        mesFim: null
      },
      {
        id: 104,
        natureza: 'despesa',
        descricao: 'Contas de Casa',
        valor: 380.00,
        tipoConta: 'Casa & Apê',
        origem: 'Débito / Pix',
        mesInicio: '2027-01',
        recorrencia: 'fixa',
        qtdParcelas: null,
        mesFim: null
      },
      {
        id: 105,
        natureza: 'despesa',
        descricao: 'Seguro (Cartão do Pai)',
        valor: 134.00,
        tipoConta: 'Terceiros',
        origem: 'Cartão do Pai',
        mesInicio: '2027-01',
        recorrencia: 'parcelada',
        qtdParcelas: 10,
        mesFim: '2027-10'
      }
    ];
  }
};
