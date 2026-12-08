/**
 * Módulo de Análise e Categorização de Faturas CSV (Nubank / Bancos)
 */
let regrasCSV = StorageService.obterRegrasCSV();
let itensFaturaAtual = [];

function renderizarRegrasCSV() {
  const container = document.getElementById('listaRegrasCSV');
  if (!container) return;

  container.innerHTML = regrasCSV.map((regra, idx) => `
    <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600">
      <strong>"${regra.palavra}"</strong> &rarr; ${regra.categoria}
      <button onclick="removerRegraCSV(${idx})" class="text-rose-500 hover:text-rose-700 font-bold ml-1">&times;</button>
    </span>
  `).join('');
}

function adicionarRegraCSV() {
  const palavraInput = document.getElementById('novaPalavra');
  const catInput = document.getElementById('novaCategoriaRegra');
  const palavra = palavraInput.value.trim().toLowerCase();
  const categoria = catInput.value.trim();

  if (!palavra || !categoria) return;

  regrasCSV.push({ palavra, categoria });
  StorageService.salvarRegrasCSV(regrasCSV);
  palavraInput.value = '';
  catInput.value = '';
  renderizarRegrasCSV();

  if (itensFaturaAtual.length > 0) {
    recategorizarEExibir();
  }
}

function removerRegraCSV(index) {
  regrasCSV.splice(index, 1);
  StorageService.salvarRegrasCSV(regrasCSV);
  renderizarRegrasCSV();

  if (itensFaturaAtual.length > 0) {
    recategorizarEExibir();
  }
}

function classificarDescricao(titulo) {
  const lower = titulo.toLowerCase();
  for (const regra of regrasCSV) {
    if (lower.includes(regra.palavra)) {
      return regra.categoria;
    }
  }
  return 'Outros Gastos';
}

function parseLinhasCSV(texto) {
  const linhas = texto.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  const itens = [];

  linhas.forEach((linha, idx) => {
    // Ignora cabeçalho padrão do Nubank (date,title,amount ou data,categoria,titulo,valor)
    if (idx === 0 && (linha.toLowerCase().includes('amount') || linha.toLowerCase().includes('valor') || linha.toLowerCase().includes('title'))) {
      return;
    }

    const separador = linha.includes(';') ? ';' : ',';
    const colunas = linha.split(separador).map(c => c.replace(/^"|"$/g, '').trim());

    if (colunas.length >= 3) {
      const data = colunas[0];
      const valorBruto = colunas[colunas.length - 1].replace('R$', '').replace(/\s/g, '');
      // Trata formato BR (1.234,56) ou US (1234.56)
      const valorNum = valorBruto.includes(',') && valorBruto.includes('.')
        ? parseFloat(valorBruto.replace(/\./g, '').replace(',', '.'))
        : parseFloat(valorBruto.replace(',', '.'));

      const titulo = colunas.slice(1, colunas.length - 1).join(' - ');

      if (!isNaN(valorNum) && valorNum > 0) {
        itens.push({ data, titulo, valor: valorNum });
      }
    }
  });

  return itens;
}

function processarArquivoCSV(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function(e) {
    itensFaturaAtual = parseLinhasCSV(e.target.result);
    recategorizarEExibir();
  };
  reader.readAsText(file, 'UTF-8');
}

function analisarTextoColado() {
  const texto = document.getElementById('textoCSVManual').value;
  itensFaturaAtual = parseLinhasCSV(texto);
  recategorizarEExibir();
}

function recategorizarEExibir() {
  const painelResultado = document.getElementById('resultadoRaioX');
  if (itensFaturaAtual.length === 0) {
    alert('Nenhum item válido encontrado. Verifique se o CSV possui colunas: data, descrição, valor.');
    return;
  }

  painelResultado.classList.remove('hidden');

  let totalGeral = 0;
  const agrupado = {};

  const itensClassificados = itensFaturaAtual.map(item => {
    const grupo = classificarDescricao(item.titulo);
    totalGeral += item.valor;
    agrupado[grupo] = (agrupado[grupo] || 0) + item.valor;
    return { ...item, grupo };
  });

  document.getElementById('totalFaturaCSV').textContent = formatarMoeda(totalGeral);

  // Ordena grupos do maior gasto para o menor
  const gruposOrdenados = Object.entries(agrupado).sort((a, b) => b[1] - a[1]);

  document.getElementById('resumoCategoriasCSV').innerHTML = gruposOrdenados.map(([grupo, valor]) => {
    const pct = totalGeral > 0 ? Math.round((valor / totalGeral) * 100) : 0;
    return `
      <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-700/40 border border-slate-200 dark:border-slate-700">
        <div class="flex justify-between text-sm font-semibold mb-1">
          <span>${grupo}</span>
          <span>${formatarMoeda(valor)} <span class="text-xs text-slate-400">(${pct}%)</span></span>
        </div>
        <div class="w-full bg-slate-200 dark:bg-slate-600 h-2 rounded-full overflow-hidden">
          <div class="bg-purple-600 h-2 rounded-full" style="width: ${pct}%"></div>
        </div>
      </div>
    `;
  }).join('');

  document.getElementById('tabelaItensCSV').innerHTML = itensClassificados.map(item => `
    <tr class="hover:bg-slate-50 dark:hover:bg-slate-700/40">
      <td class="py-2 px-4 text-slate-500">${item.data}</td>
      <td class="py-2 px-4 font-medium">${item.titulo}</td>
      <td class="py-2 px-4"><span class="px-2 py-0.5 rounded-full bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300 font-semibold">${item.grupo}</span></td>
      <td class="py-2 px-4 text-right font-bold">${formatarMoeda(item.valor)}</td>
    </tr>
  `).join('');
}
