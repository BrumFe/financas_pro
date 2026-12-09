/**
 * Store Centralizado da Aplicação (Estado Único)
 */
const AppState = {
  lancamentos: StorageService.obterLancamentos(),
  regrasCSV: StorageService.obterRegrasCSV(),
  mesSelecionado: StorageService.obterUltimoMes(),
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

  definirMes(mes) {
    if (!mes) return;
    this.mesSelecionado = mes;
    StorageService.salvarUltimoMes(mes);
  }
};
