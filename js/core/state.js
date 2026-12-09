/**
 * Store Centralizado da Aplicação (Estado Único com Reatividade Observer)
 */
const AppState = {
  lancamentos: StorageService.obterLancamentos(),
  regrasCSV: StorageService.obterRegrasCSV(),
  mesSelecionado: StorageService.obterMesInicial(),
  pisoConservador: StorageService.obterPisoConservador(),
  holeritesMensais: StorageService.obterHoleritesMensais(),
  ganhosSazonais: StorageService.obterGanhosSazonais(),
  modoPrivacidade: StorageService.obterModoPrivacidade(),
  filtroRapidoAtivo: 'todos', // 'todos' | 'pendentes' | 'fixas_parcelas' | 'csv' | 'terceiros'
  filtroBlocoAtivo: 'Todos',
  filtroCategoriaAtiva: null,
  termoBusca: '',
  expandirItensCSVTabela: false,
  idItemModalPagamento: null,
  sugestaoRegraPendente: null,
  _listeners: [],

  subscribe(fn) {
    if (typeof fn === 'function') {
      this._listeners.push(fn);
    }
  },

  notificar() {
    this._listeners.forEach(fn => fn(this));
  },

  persistirLancamentos(notificarUI = false) {
    StorageService.salvarLancamentos(this.lancamentos);
    if (notificarUI) this.notificar();
  },

  persistirRegrasCSV(notificarUI = false) {
    StorageService.salvarRegrasCSV(this.regrasCSV);
    if (notificarUI) this.notificar();
  },

  persistirPisoConservador(notificarUI = false) {
    StorageService.salvarPisoConservador(this.pisoConservador);
    if (notificarUI) this.notificar();
  },

  persistirHoleritesMensais(notificarUI = false) {
    StorageService.salvarHoleritesMensais(this.holeritesMensais);
    if (notificarUI) this.notificar();
  },

  persistirGanhosSazonais(notificarUI = false) {
    StorageService.salvarGanhosSazonais(this.ganhosSazonais);
    if (notificarUI) this.notificar();
  },

  definirMes(mes, notificarUI = true) {
    if (!mes) return;
    this.mesSelecionado = mes;
    StorageService.salvarUltimoMes(mes);
    if (notificarUI) this.notificar();
  },

  alternarModoPrivacidade() {
    this.modoPrivacidade = !this.modoPrivacidade;
    StorageService.salvarModoPrivacidade(this.modoPrivacidade);
    this.notificar();
  }
};
