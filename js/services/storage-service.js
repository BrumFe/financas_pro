/**
 * Camada de Persistência Local (localStorage com gravação segura), Migração, Holerites e Backup JSON
 */
const StorageService = {
  KEYS: {
    LANCAMENTOS: 'financas_pro_lancamentos_v4',
    ULTIMO_MES: 'financas_pro_ultimo_mes_v4',
    REGRAS_CSV: 'financas_pro_regras_csv_v4',
    TEMA: 'financas_pro_tema_v4',
    PISO_CONSERVADOR: 'financas_pro_piso_conservador_v4',
    HOLERITES_MENSAIS: 'financas_pro_holerites_mensais_v4',
    GANHOS_SAZONAIS: 'financas_pro_ganhos_sazonais_v4',
    ULTIMO_BACKUP: 'financas_pro_ultimo_backup_v4',
    PRIVACIDADE: 'financas_pro_privacidade_v4'
  },

  PISO_CONSERVADOR_PADRAO: 4227.31,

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

  _gravarSeguro(chave, valorString) {
    try {
      localStorage.setItem(chave, valorString);
      return true;
    } catch (e) {
      console.error(`Falha ao gravar em ${chave}:`, e);
      alert('Atenção: não foi possível salvar os dados no navegador (armazenamento cheio ou bloqueado). Exporte um Backup JSON imediatamente.');
      return false;
    }
  },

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
        else if (item.tipoConta === 'Terceiros' || item.natureza === 'terceiro_no_meu_cartao' || item.terceiroNoCartao) categoria = 'Terceiros';
        else categoria = 'Outros Gastos';
      }
      const isTerceiroCartao = item.natureza === 'terceiro_no_meu_cartao' || Boolean(item.terceiroNoCartao);
      return {
        ...item,
        valor: Number(item.valor) || 0,
        categoria,
        categoriaManual: Boolean(item.categoriaManual),
        terceiroNoCartao: isTerceiroCartao,
        diaVencimento: item.diaVencimento || null,
        pagamentosPorMes: item.pagamentosPorMes && typeof item.pagamentosPorMes === 'object' ? item.pagamentosPorMes : {}
      };
    });
  },

  salvarLancamentos(lista) {
    this._gravarSeguro(this.KEYS.LANCAMENTOS, JSON.stringify(lista));
  },

  obterMesInicial() {
    const salvo = localStorage.getItem(this.KEYS.ULTIMO_MES);
    if (salvo && /^\d{4}-\d{2}$/.test(salvo)) {
      return salvo;
    }
    return Utils.obterCompetenciaInicialInteligente(new Date());
  },

  salvarUltimoMes(mes) {
    if (mes && /^\d{4}-\d{2}$/.test(mes)) {
      this._gravarSeguro(this.KEYS.ULTIMO_MES, mes);
    }
  },

  obterPisoConservador() {
    const raw = localStorage.getItem(this.KEYS.PISO_CONSERVADOR);
    const val = raw !== null ? parseFloat(raw) : NaN;
    return !isNaN(val) && val > 0 ? Utils.arredondarMoeda(val) : this.PISO_CONSERVADOR_PADRAO;
  },

  salvarPisoConservador(valor) {
    const num = parseFloat(valor);
    if (!isNaN(num) && num > 0) {
      this._gravarSeguro(this.KEYS.PISO_CONSERVADOR, String(Utils.arredondarMoeda(num)));
    }
  },

  obterHoleritesMensais() {
    try {
      const raw = localStorage.getItem(this.KEYS.HOLERITES_MENSAIS);
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    } catch {
      return {};
    }
  },

  salvarHoleritesMensais(mapa) {
    this._gravarSeguro(this.KEYS.HOLERITES_MENSAIS, JSON.stringify(mapa || {}));
  },

  obterGanhosSazonais() {
    try {
      const raw = localStorage.getItem(this.KEYS.GANHOS_SAZONAIS);
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    } catch {
      return {};
    }
  },

  salvarGanhosSazonais(mapa) {
    this._gravarSeguro(this.KEYS.GANHOS_SAZONAIS, JSON.stringify(mapa || {}));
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
    this._gravarSeguro(this.KEYS.REGRAS_CSV, JSON.stringify(regras));
  },

  obterTema() {
    return localStorage.getItem(this.KEYS.TEMA) || 'light';
  },

  salvarTema(tema) {
    this._gravarSeguro(this.KEYS.TEMA, tema);
  },

  obterModoPrivacidade() {
    return localStorage.getItem(this.KEYS.PRIVACIDADE) === 'true';
  },

  salvarModoPrivacidade(ativo) {
    this._gravarSeguro(this.KEYS.PRIVACIDADE, ativo ? 'true' : 'false');
  },

  registrarBackupRealizado() {
    this._gravarSeguro(this.KEYS.ULTIMO_BACKUP, new Date().toISOString());
  },

  precisaAlertaBackup() {
    const ultimo = localStorage.getItem(this.KEYS.ULTIMO_BACKUP);
    const lancamentos = this.obterLancamentos();
    if (lancamentos.length === 0) return false;
    if (!ultimo) return true;
    const dias = (Date.now() - new Date(ultimo).getTime()) / (1000 * 60 * 60 * 24);
    return dias >= 30;
  },

  obterDadosExemplo() {
    const mesBase = Utils.obterCompetenciaInicialInteligente(new Date());
    const anoBase = mesBase.slice(0, 4);
    const mesFimParcela = Utils.somarMeses(mesBase, 9);

    return [
      {
        id: 102,
        natureza: 'despesa',
        descricao: 'Parcela Apartamento',
        valor: 1384.01,
        tipoConta: 'Casa & Apê',
        categoria: 'Casa & Contas Fixas',
        categoriaManual: false,
        origem: 'Débito / Pix',
        mesInicio: mesBase,
        recorrencia: 'fixa',
        qtdParcelas: null,
        mesFim: null,
        diaVencimento: 10,
        pagamentosPorMes: { [mesBase]: { pago: true, valorPago: 1384.01 } }
      },
      {
        id: 103,
        natureza: 'despesa',
        descricao: 'Conta de Luz (Enel)',
        valor: 185.00,
        tipoConta: 'Casa & Apê',
        categoria: 'Casa & Contas Fixas',
        categoriaManual: false,
        origem: 'Débito / Pix',
        mesInicio: mesBase,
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
        categoriaManual: false,
        origem: 'Débito / Pix',
        mesInicio: mesBase,
        recorrencia: 'fixa',
        qtdParcelas: null,
        mesFim: null,
        diaVencimento: 20,
        pagamentosPorMes: {}
      },
      {
        id: 105,
        natureza: 'despesa',
        descricao: `Seguro (${anoBase}) - Cartão do Pai`,
        valor: 134.00,
        tipoConta: 'Terceiros',
        categoria: 'Terceiros',
        categoriaManual: false,
        origem: 'Cartão do Pai',
        mesInicio: mesBase,
        recorrencia: 'parcelada',
        qtdParcelas: 10,
        mesFim: mesFimParcela,
        diaVencimento: 12,
        pagamentosPorMes: {}
      }
    ];
  }
};
