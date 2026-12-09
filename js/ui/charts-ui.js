/**
 * Camada de Visualização Gráfica (Chart.js)
 */
const ChartsUI = {
  chartTipos: null,
  chartBalanco: null,

  atualizar(resumo) {
    if (typeof Chart === 'undefined') return;

    const isDark = document.documentElement.classList.contains('dark');
    const corTexto = isDark ? '#cbd5e1' : '#475569';
    const corGrid = isDark ? 'rgba(148, 163, 184, 0.15)' : 'rgba(148, 163, 184, 0.25)';

    // 1. Gráfico Doughnut: Divisão por Tipo de Conta
    const ctxTipos = document.getElementById('graficoTipos');
    if (ctxTipos) {
      const dadosTipos = [
        resumo.totalCartoesLiquido,
        resumo.totalCasa,
        resumo.totalEmprestimos,
        Math.max(0, resumo.terceirosAPagar)
      ];

      if (this.chartTipos) this.chartTipos.destroy();
      this.chartTipos = new Chart(ctxTipos, {
        type: 'doughnut',
        data: {
          labels: ['Cartões (Líq.)', 'Casa & Apê', 'Empréstimos', 'Terceiros a Pagar'],
          datasets: [{
            data: dadosTipos,
            backgroundColor: ['#9333ea', '#0284c7', '#f59e0b', '#0d9488'],
            borderWidth: 0,
            hoverOffset: 6
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '65%',
          plugins: {
            legend: {
              position: 'bottom',
              labels: { color: corTexto, boxWidth: 12, font: { size: 11 } }
            },
            tooltip: {
              callbacks: {
                label: (ctx) => ` ${ctx.label}: ${Utils.formatarMoeda(ctx.parsed)}`
              }
            }
          }
        }
      });
    }

    // 2. Gráfico de Barras: Balanço Mensal (Piso vs Receita Real vs Custo vs Sobra)
    const ctxBalanco = document.getElementById('graficoBalanco');
    if (ctxBalanco) {
      if (this.chartBalanco) this.chartBalanco.destroy();
      this.chartBalanco = new Chart(ctxBalanco, {
        type: 'bar',
        data: {
          labels: ['Piso Base', 'Entradas Totais', 'Custo Real', 'Sobra Real'],
          datasets: [{
            label: 'R$',
            data: [
              resumo.pisoGarantido,
              resumo.totalReceitas,
              resumo.custoRealMes,
              resumo.sobraReal
            ],
            backgroundColor: [
              '#6366f1',
              '#10b981',
              '#f43f5e',
              resumo.sobraReal >= 0 ? '#0ea5e9' : '#dc2626'
            ],
            borderRadius: 8
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: {
              callbacks: {
                label: (ctx) => ` ${Utils.formatarMoeda(ctx.parsed.y)}`
              }
            }
          },
          scales: {
            x: {
              ticks: { color: corTexto, font: { size: 11 } },
              grid: { display: false }
            },
            y: {
              ticks: {
                color: corTexto,
                font: { size: 11 },
                callback: (v) => (typeof AppState !== 'undefined' && AppState.modoPrivacidade) ? 'R$ •••' : `R$ ${v}`
              },
              grid: { color: corGrid }
            }
          }
        }
      });
    }
  }
};
