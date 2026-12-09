import {
  getMonthKey,
  formatMonthLabel,
  formatBRL,
  getPayslipForMonth,
  calculatePayslipTotals,
  getMonthExpenses,
  calculateAnnualExtras
} from "./domain.js";

export async function loadVersionBadge() {
  try {
    const res = await fetch("version.json?t=" + Date.now());
    if (res.ok) {
      const data = await res.json();
      const el = document.getElementById("versionBadge");
      if (el) el.textContent = `v${data.version} • build #${data.build}`;
    }
  } catch (_) {}
}

export function renderDashboard(state, currentDate) {
  const monthKey = getMonthKey(currentDate);
  document.getElementById("currentMonthLabel").textContent = formatMonthLabel(currentDate);

  const ps = getPayslipForMonth(state, monthKey);
  const { folhaLiquida, sazonais, total } = calculatePayslipTotals(ps);

  // Pill & status
  const pill = document.getElementById("payslipStatusPill");
  const sourceTag = document.getElementById("incomeSourceTag");
  if (ps.locked) {
    pill.textContent = "Holerite Fechado (Dia 26 conferido)";
    pill.className = "pill pill-locked";
    sourceTag.textContent = "Holerite Fechado";
  } else {
    pill.textContent = `Base Conservadora (${formatBRL(state.conservativeBaseNet)})`;
    pill.className = "pill pill-conservative";
    sourceTag.textContent = "Piso Conservador";
  }

  // Expenses & KPIs
  const expenses = getMonthExpenses(state, monthKey);
  const totalFixed = expenses.filter(e => e.type === "fixed").reduce((s, e) => s + Number(e.amount), 0);
  const totalVar = expenses.filter(e => e.type === "variable").reduce((s, e) => s + Number(e.amount), 0);
  const totalOut = totalFixed + totalVar;
  const paidCount = expenses.filter(e => e.paid).length;
  const paidPct = expenses.length ? Math.round((paidCount / expenses.length) * 100) : 100;

  const balance = total - totalOut;
  const baseCoverage = state.conservativeBaseNet > 0
    ? Math.round((totalOut / state.conservativeBaseNet) * 100)
    : 0;

  document.getElementById("kpiIncome").textContent = formatBRL(total);
  document.getElementById("kpiIncomeBreakdown").textContent =
    `Folha: ${formatBRL(folhaLiquida)} • Sazonais (13º/PLR): ${formatBRL(sazonais)}`;

  document.getElementById("kpiExpense").textContent = formatBRL(totalOut);
  document.getElementById("kpiExpenseBreakdown").textContent =
    `Fixas: ${formatBRL(totalFixed)} • Variáveis: ${formatBRL(totalVar)}`;
  document.getElementById("paidProgressTag").textContent = `${paidPct}% pago (${paidCount}/${expenses.length})`;

  const balEl = document.getElementById("kpiBalance");
  balEl.textContent = formatBRL(balance);
  balEl.style.color = balance >= 0 ? "#34d399" : "#f87171";

  const healthTag = document.getElementById("healthTag");
  if (balance < 0) healthTag.textContent = "Atenção";
  else if (baseCoverage <= 80) healthTag.textContent = "Blindado no Piso";
  else healthTag.textContent = "No Limite";

  document.getElementById("kpiBaseCoverage").textContent =
    `Comprometimento do piso garantido: ${baseCoverage}%`;

  document.getElementById("kpiAnnualExtras").textContent =
    formatBRL(calculateAnnualExtras(state, currentDate.getFullYear()));

  renderIncomeChips(ps);
  renderCategoryBars(expenses, state.conservativeBaseNet);
  renderExpensesTable(expenses);
}

function renderIncomeChips(ps) {
  const container = document.getElementById("incomeItemsContainer");
  container.innerHTML = `
    <div class="inc-chip">
      <span class="inc-chip-label">Salário Líquido Base</span>
      <span class="inc-chip-val">${formatBRL(ps.baseNet)}</span>
    </div>
    <div class="inc-chip">
      <span class="inc-chip-label">Sobreaviso / Extras / Noturno</span>
      <span class="inc-chip-val ${ps.variableNet > 0 ? "pos" : ""}">+ ${formatBRL(ps.variableNet)}</span>
    </div>
    <div class="inc-chip">
      <span class="inc-chip-label">Descontos Pontuais Folha</span>
      <span class="inc-chip-val ${ps.oneOffDiscount > 0 ? "neg" : ""}">- ${formatBRL(ps.oneOffDiscount)}</span>
    </div>
    <div class="inc-chip">
      <span class="inc-chip-label">13º Salário</span>
      <span class="inc-chip-val ${ps.thirteenth > 0 ? "pos" : ""}">+ ${formatBRL(ps.thirteenth)}</span>
    </div>
    <div class="inc-chip">
      <span class="inc-chip-label">PLR / Bônus</span>
      <span class="inc-chip-val ${ps.plr > 0 ? "pos" : ""}">+ ${formatBRL(ps.plr)}</span>
    </div>
    <div class="inc-chip">
      <span class="inc-chip-label">Férias / Outros Ganhos</span>
      <span class="inc-chip-val ${ps.vacationOther > 0 ? "pos" : ""}">+ ${formatBRL(ps.vacationOther)}</span>
    </div>
  `;
}

function renderCategoryBars(expenses, conservativeBaseNet) {
  const catMap = {};
  expenses.forEach(e => {
    catMap[e.category] = (catMap[e.category] || 0) + Number(e.amount);
  });
  const catContainer = document.getElementById("categoryBars");
  const sortedCats = Object.entries(catMap).sort((a, b) => b[1] - a[1]);

  if (!sortedCats.length) {
    catContainer.innerHTML = `<p class="panel-desc">Nenhuma despesa cadastrada neste mês.</p>`;
    return;
  }

  catContainer.innerHTML = sortedCats.map(([cat, val]) => {
    const pct = conservativeBaseNet > 0 ? Math.min(100, Math.round((val / conservativeBaseNet) * 100)) : 0;
    return `
      <div class="cat-row">
        <div class="cat-row-top">
          <span>${cat}</span>
          <strong>${formatBRL(val)} (${pct}% do piso)</strong>
        </div>
        <div class="bar-track">
          <div class="bar-fill" style="width:${pct}%"></div>
        </div>
      </div>
    `;
  }).join("");
}

function renderExpensesTable(expenses) {
  const filter = document.getElementById("filterType").value;
  const filtered = expenses.filter(e => {
    if (filter === "fixed") return e.type === "fixed";
    if (filter === "variable") return e.type === "variable";
    if (filter === "pending") return !e.paid;
    return true;
  });

  const tbody = document.getElementById("expensesTableBody");
  if (!filtered.length) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;color:var(--text-muted);padding:18px;">Nenhum lançamento encontrado para este filtro.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map(item => `
    <tr>
      <td>
        <button class="status-btn ${item.paid ? "status-paid" : "status-pending"}" data-action="toggle-paid" data-id="${item.id}">
          ${item.paid ? "Pago" : "Pendente"}
        </button>
      </td>
      <td><strong>${item.title}</strong></td>
      <td>${item.category}</td>
      <td>${item.type === "fixed" ? "Fixa" : "Variável"}</td>
      <td>Dia ${String(item.dueDay).padStart(2, "0")}</td>
      <td class="right"><strong>${formatBRL(item.amount)}</strong></td>
      <td class="right">
        <button class="btn-del" data-action="delete-expense" data-id="${item.id}" data-type="${item.type}" title="Remover">Excluir</button>
      </td>
    </tr>
  `).join("");
}

export function openModal(id) {
  document.getElementById(id).classList.remove("hidden");
}

export function closeModal(id) {
  document.getElementById(id).classList.add("hidden");
}
