/**
 * Camada de Gráficos (Chart.js)
 */
const ChartsUI = {
  chartTipos: null,
  chartBalanco: null,

  atualizar(resumo) {
    if (typeof Chart === 'undefined') return;

    const isDark = document.documentElement.classList.contains('dark');
    const corTexto = isDark ? '#cbd5e1' : '#475569';

    const canvasTipos = document.getElementById('graficoTipos');
    if (canvasTipos) {
      if (this.chartTipos) this.chartTipos.destroy();
      this.chartTipos = new Chart(canvasTipos.getContext('2d'), {
        type: 'doughnut',
        data: {
          labels: ['Cartões', 'Empréstimos', 'Casa & Apê', 'Terceiros'],
          datasets: [{
            data: [
              resumo.totalCartoesLiquido,
              resumo.totalEmprestimos,
              resumo.totalCasa,
              resumo.terceirosAPagar
            ],
            backgroundColor: ['#9333ea', '#f59e0b', '#0284c7', '#0d9488'],
            borderWidth: 0
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { position: 'right', labels: { color: corTexto, boxWidth: 12 } }
          }
        }
      });
    }

    const canvasBalanco = document.getElementById('graficoBalanco');
    if (canvasBalanco) {
      if (this.chartBalanco) this.chartBalanco.destroy();
      this.chartBalanco = new Chart(canvasBalanco.getContext('2d'), {
        type: 'bar',
        data: {
          labels: ['Entradas', 'Custo Real', 'Sobra'],
          datasets: [{
            data: [
              resumo.totalReceitas,
              resumo.custoRealMes,
              Math.max(0, resumo.sobraReal)
            ],
            backgroundColor: ['#10b981', '#e11d48', '#6366f1'],
            borderRadius: 8
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: {
            y: { ticks: { color: corTexto }, grid: { color: isDark ? '#334155' : '#e2e8f0' } },
            x: { ticks: { color: corTexto }, grid: { display: false } }
          }
        }
      });
    }
  }
};
