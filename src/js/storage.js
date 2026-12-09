import { STORAGE_KEY, DEFAULT_CONSERVATIVE_NET, DEFAULT_FIXED_TEMPLATES } from "./config.js";

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        conservativeBaseNet: parsed.conservativeBaseNet ?? DEFAULT_CONSERVATIVE_NET,
        payslips: parsed.payslips || {},
        fixedTemplates: parsed.fixedTemplates || structuredClone(DEFAULT_FIXED_TEMPLATES),
        variableExpenses: parsed.variableExpenses || {},
        paidStatus: parsed.paidStatus || {}
      };
    }
  } catch (err) {
    console.error("Erro ao carregar dados salvos:", err);
  }
  return {
    conservativeBaseNet: DEFAULT_CONSERVATIVE_NET,
    payslips: {},
    fixedTemplates: structuredClone(DEFAULT_FIXED_TEMPLATES),
    variableExpenses: {},
    paidStatus: {}
  };
}

export function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function exportBackupFile(state, monthKey) {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `financas-pro-backup-${monthKey}.json`;
  a.click();
}
