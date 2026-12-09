/**
 * Utilitários puros de formatação, manipulação de competência (YYYY-MM), datas e sanitização HTML
 */
const Utils = {
  formatarMoeda(valor, ignorarPrivacidade = false) {
    if (!ignorarPrivacidade && typeof AppState !== 'undefined' && AppState.modoPrivacidade) {
      return 'R$ •••••';
    }
    const num = Number(valor) || 0;
    return num.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  },

  mesParaIndice(ym) {
    if (!ym || !ym.includes('-')) return 0;
    const [ano, mes] = ym.split('-').map(Number);
    return ano * 12 + (mes - 1);
  },

  indiceParaMes(idx) {
    const ano = Math.floor(idx / 12);
    const mes = (idx % 12) + 1;
    return `${ano}-${String(mes).padStart(2, '0')}`;
  },

  somarMeses(ym, qtd) {
    return this.indiceParaMes(this.mesParaIndice(ym) + qtd);
  },

  obterCompetenciaInicialInteligente(dataRef = new Date()) {
    const ano = dataRef.getFullYear();
    const mes = dataRef.getMonth() + 1; // 1-12
    const dia = dataRef.getDate();
    const ymAtual = `${ano}-${String(mes).padStart(2, '0')}`;
    // A partir do dia 26 de cada mês, posiciona automaticamente no mês seguinte para fechamento do holerite
    return dia >= 26 ? this.somarMeses(ymAtual, 1) : ymAtual;
  },

  extrairDiaData(dataStr) {
    if (!dataStr || typeof dataStr !== 'string') return 99;
    const limpo = dataStr.trim();
    // Formato ISO: YYYY-MM-DD
    const matchISO = limpo.match(/^\d{4}-\d{2}-(\d{2})/);
    if (matchISO) return parseInt(matchISO[1], 10);
    // Formato BR: DD/MM/YYYY ou DD-MM-YYYY
    const matchBR = limpo.match(/^(\d{2})[\/-]\d{2}[\/-]\d{4}/);
    if (matchBR) return parseInt(matchBR[1], 10);
    return 99;
  },

  escapeHTML(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  },

  escaparRegex(str) {
    return String(str ?? '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  },

  arredondarMoeda(valor) {
    return Math.round((Number(valor) || 0) * 100) / 100;
  }
};
