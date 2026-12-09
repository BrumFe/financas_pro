/**
 * Utilitários puros de formatação, manipulação de competência (YYYY-MM) e sanitização HTML
 */
const Utils = {
  formatarMoeda(valor) {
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

  escapeHTML(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  },

  arredondarMoeda(valor) {
    return Math.round((Number(valor) || 0) * 100) / 100;
  }
};
