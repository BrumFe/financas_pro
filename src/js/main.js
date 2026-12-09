import { DEFAULT_CONSERVATIVE_NET, MONTH_NAMES } from "./config.js";
import { loadState, saveState, exportBackupFile } from "./storage.js";
import {
  getInitialReferenceDate,
  getMonthKey,
  formatBRL,
  getPayslipForMonth,
  calculatePayslipTotals,
  parseCsvExpenses
} from "./domain.js";
import { loadVersionBadge, renderDashboard, openModal, closeModal } from "./ui.js";

const state = loadState();
let currentDate = getInitialReferenceDate();

function refresh() {
  saveState(state);
  renderDashboard(state, currentDate);
}

// Fechar modais
document.querySelectorAll("[data-close]").forEach(btn => {
  btn.addEventListener("click", () => closeModal(btn.getAttribute("data-close")));
});

// Delegação de cliques na tabela (baixa e exclusão)
document.getElementById("expensesTableBody").addEventListener("click", e => {
  const btn = e.target.closest("button[data-action]");
  if (!btn) return;

  const action = btn.getAttribute("data-action");
  const id = btn.getAttribute("data-id");
  const monthKey = getMonthKey(currentDate);

  if (action === "toggle-paid") {
    const key = `${monthKey}:${id}`;
    state.paidStatus[key] = !state.paidStatus[key];
    refresh();
  } else if (action === "delete-expense") {
    const type = btn.getAttribute("data-type");
    if (type === "fixed") {
      if (!confirm("Remover esta conta fixa de todos os meses?")) return;
      state.fixedTemplates = state.fixedTemplates.filter(t => t.id !== id);
    } else {
      state.variableExpenses[monthKey] = (state.variableExpenses[monthKey] || []).filter(v => v.id !== id);
    }
    refresh();
  }
});

// Modal Holerite
function openPayslipModal() {
  const monthKey = getMonthKey(currentDate);
  const ps = getPayslipForMonth(state, monthKey);
  document.getElementById("modalPayslipMonth").textContent =
    `${MONTH_NAMES[currentDate.getMonth()]}/${currentDate.getFullYear()}`;
  document.getElementById("psBaseNet").value = ps.baseNet;
  document.getElementById("psVariableNet").value = ps.variableNet;
  document.getElementById("psOneOffDiscount").value = ps.oneOffDiscount;
  document.getElementById("ps13th").value = ps.thirteenth;
  document.getElementById("psPlr").value = ps.plr;
  document.getElementById("psVacationOther").value = ps.vacationOther;
  document.getElementById("psLocked").checked = ps.locked;
  document.getElementById("psNotes").value = ps.notes || "";
  updatePayslipPreview();
  openModal("modalPayslip");
}

function updatePayslipPreview() {
  const preview = calculatePayslipTotals({
    baseNet: document.getElementById("psBaseNet").value,
    variableNet: document.getElementById("psVariableNet").value,
    oneOffDiscount: document.getElementById("psOneOffDiscount").value,
    thirteenth: document.getElementById("ps13th").value,
    plr: document.getElementById("psPlr").value,
    vacationOther: document.getElementById("psVacationOther").value
  });
  document.getElementById("psPreviewTotal").textContent = formatBRL(preview.total);
}

["psBaseNet", "psVariableNet", "psOneOffDiscount", "ps13th", "psPlr", "psVacationOther"].forEach(id => {
  document.getElementById(id).addEventListener("input", updatePayslipPreview);
});

document.getElementById("btnCloneLastPayslip").addEventListener("click", () => {
  const prev = new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1);
  const prevPs = getPayslipForMonth(state, getMonthKey(prev));
  document.getElementById("psBaseNet").value = prevPs.baseNet;
  document.getElementById("psVariableNet").value = prevPs.variableNet;
  document.getElementById("psOneOffDiscount").value = prevPs.oneOffDiscount;
  document.getElementById("psNotes").value = `Clonado de ${MONTH_NAMES[prev.getMonth()]}/${prev.getFullYear()}`;
  updatePayslipPreview();
});

document.getElementById("formPayslip").addEventListener("submit", e => {
  e.preventDefault();
  const monthKey = getMonthKey(currentDate);
  state.payslips[monthKey] = {
    baseNet: parseFloat(document.getElementById("psBaseNet").value) || 0,
    variableNet: parseFloat(document.getElementById("psVariableNet").value) || 0,
    oneOffDiscount: parseFloat(document.getElementById("psOneOffDiscount").value) || 0,
    thirteenth: parseFloat(document.getElementById("ps13th").value) || 0,
    plr: parseFloat(document.getElementById("psPlr").value) || 0,
    vacationOther: parseFloat(document.getElementById("psVacationOther").value) || 0,
    locked: document.getElementById("psLocked").checked,
    notes: document.getElementById("psNotes").value.trim()
  };
  closeModal("modalPayslip");
  refresh();
});

// Configurar Piso Global
document.getElementById("btnConfigureBase").addEventListener("click", () => {
  document.getElementById("globalBaseNet").value = state.conservativeBaseNet;
  openModal("modalBaseConfig");
});

document.getElementById("formBaseConfig").addEventListener("submit", e => {
  e.preventDefault();
  state.conservativeBaseNet = parseFloat(document.getElementById("globalBaseNet").value) || DEFAULT_CONSERVATIVE_NET;
  closeModal("modalBaseConfig");
  refresh();
});

// Nova Despesa
document.getElementById("btnOpenExpense").addEventListener("click", () => openModal("modalExpense"));
document.getElementById("formExpense").addEventListener("submit", e => {
  e.preventDefault();
  const title = document.getElementById("expTitle").value.trim();
  const amount = parseFloat(document.getElementById("expAmount").value) || 0;
  const dueDay = parseInt(document.getElementById("expDueDay").value, 10) || 10;
  const category = document.getElementById("expCategory").value;
  const type = document.getElementById("expType").value;
  const id = "item-" + Date.now();

  if (type === "fixed") {
    state.fixedTemplates.push({ id, title, amount, dueDay, category });
  } else {
    const monthKey = getMonthKey(currentDate);
    state.variableExpenses[monthKey] = state.variableExpenses[monthKey] || [];
    state.variableExpenses[monthKey].push({ id, title, amount, dueDay, category });
  }
  e.target.reset();
  closeModal("modalExpense");
  refresh();
});

// Importar CSV
document.getElementById("btnOpenCsv").addEventListener("click", () => openModal("modalCsv"));
document.getElementById("btnProcessCsv").addEventListener("click", () => {
  const file = document.getElementById("csvFileInput").files[0];
  if (!file) return alert("Selecione um arquivo CSV primeiro.");
  const reader = new FileReader();
  reader.onload = ev => {
    const items = parseCsvExpenses(ev.target.result);
    const monthKey = getMonthKey(currentDate);
    state.variableExpenses[monthKey] = state.variableExpenses[monthKey] || [];
    state.variableExpenses[monthKey].push(...items);
    closeModal("modalCsv");
    refresh();
    alert(`${items.length} lançamento(s) importado(s) para ${MONTH_NAMES[currentDate.getMonth()]}.`);
  };
  reader.readAsText(file, "UTF-8");
});

// Backup
document.getElementById("btnExportBackup").addEventListener("click", () => {
  exportBackupFile(state, getMonthKey(currentDate));
});

// Navegação & Atalhos
document.getElementById("btnPrevMonth").addEventListener("click", () => {
  currentDate = new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1);
  renderDashboard(state, currentDate);
});
document.getElementById("btnNextMonth").addEventListener("click", () => {
  currentDate = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1);
  renderDashboard(state, currentDate);
});
document.getElementById("btnOpenPayslip").addEventListener("click", openPayslipModal);
document.getElementById("btnQuickEditPayslip").addEventListener("click", openPayslipModal);
document.getElementById("cardIncome").addEventListener("click", openPayslipModal);
document.getElementById("filterType").addEventListener("change", () => renderDashboard(state, currentDate));

loadVersionBadge();
renderDashboard(state, currentDate);
