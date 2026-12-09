/**
 * Store Centralizado da Aplicação (Estado Único)
 */
const AppState = {
  lancamentos: StorageService.obterLancamentos(),
  regrasCSV: StorageService.obterRegrasCSV(),
  mesSelecionado: StorageService.obterMesInicial(),
  pisoConservador: StorageService.obterPisoConservador(),
  holeritesMensais: StorageService.obterHoleritesMensais(),
  ganhosSazonais: StorageService.obterGanhosSazonais(),
  filtroRapidoAtivo: 'todos', // 'todos' | 'pendentes' | 'fixas_parcelas' | 'csv' | 'terceiros'
  filtroBlocoAtivo: 'Todos',
  filtroCategoriaAtiva: null,
  expandirItensCSVTabela: false,
  idItemModalPagamento: null,
  sugestaoRegraPendente: null,

  persistirLancamentos() {
    StorageService.salvarLancamentos(this.lancamentos);
  },

  persistirRegrasCSV() {
    StorageService.salvarRegrasCSV(this.regrasCSV);
  },

  persistirPisoConservador() {
    StorageService.salvarPisoConservador(this.pisoConservador);
  },

  persistirHoleritesMensais() {
    StorageService.salvarHoleritesMensais(this.holeritesMensais);
  },

  persistirGanhosSazonais() {
    StorageService.salvarGanhosSazonais(this.ganhosSazonais);
  },

  definirMes(mes) {
    if (!mes) return;
    this.mesSelecionado = mes;
    StorageService.salvarUltimoMes(mes);
  }
};
