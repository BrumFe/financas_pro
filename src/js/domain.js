import { MONTH_NAMES } from "./config.js";

export function getInitialReferenceDate(now = new Date()) {
  if (now.getDate() >= 26) {
    return new Date(now.getFullYear(), now.getMonth() + 1, 1);
  }
  return new Date(now.getFullYear(), now.getMonth(), 1);
}

export function getMonthKey(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

export function formatMonthLabel(dateObj) {
  return `${MONTH_NAMES[dateObj.getMonth()]} ${dateObj.getFullYear()}`;
}

export function formatBRL(val) {
  return Number(val || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL"
  });
}

export function getPayslipForMonth(state, monthKey) {
  if (state.payslips[monthKey]) {
    return state.payslips[monthKey];
  }
  return {
    baseNet: state.conservativeBaseNet,
    variableNet: 0,
    oneOffDiscount: 0,
    thirteenth: 0,
    plr: 0,
    vacationOther: 0,
    locked: false,
    notes: ""
  };
}

export function calculatePayslipTotals(ps) {
  const folhaLiquida =
    Number(ps.baseNet || 0) +
    Number(ps.variableNet || 0) -
    Number(ps.oneOffDiscount || 0);

  const sazonais =
    Number(ps.thirteenth || 0) +
    Number(ps.plr || 0) +
    Number(ps.vacationOther || 0);

  return {
    folhaLiquida,
    sazonais,
    total: folhaLiquida + sazonais
  };
}

export function getMonthExpenses(state, monthKey) {
  const fixed = state.fixedTemplates.map(item => ({
    ...item,
    type: "fixed",
    paid: Boolean(state.paidStatus[`${monthKey}:${item.id}`])
  }));
  const vars = (state.variableExpenses[monthKey] || []).map(item => ({
    ...item,
    type: "variable",
    paid: Boolean(state.paidStatus[`${monthKey}:${item.id}`])
  }));
  return [...fixed, ...vars].sort((a, b) => a.dueDay - b.dueDay);
}

export function calculateAnnualExtras(state, year) {
  const prefix = String(year);
  let sum = 0;
  Object.entries(state.payslips).forEach(([k, val]) => {
    if (k.startsWith(prefix)) {
      sum +=
        Number(val.variableNet || 0) +
        Number(val.thirteenth || 0) +
        Number(val.plr || 0) +
        Number(val.vacationOther || 0);
    }
  });
  return sum;
}

export function parseCsvExpenses(csvText) {
  const lines = csvText.split(/\r?\n/).filter(Boolean);
  const parsed = [];
  lines.forEach((line, idx) => {
    const parts = line.includes(";") ? line.split(";") : line.split(",");
    if (parts.length >= 2) {
      const rawTitle = parts.length >= 3 ? parts[1] : parts[0];
      const rawVal = parts[parts.length - 1]
        .replace("R$", "")
        .replace(/\./g, "")
        .replace(",", ".")
        .trim();
      const val = parseFloat(rawVal);
      if (!isNaN(val) && val > 0 && !(idx === 0 && isNaN(val))) {
        parsed.push({
          id: `csv-${Date.now()}-${idx}`,
          title: rawTitle.trim() || "Lançamento CSV",
          amount: val,
          dueDay: 15,
          category: "Cartão de Crédito"
        });
      }
    }
  });
  return parsed;
}
