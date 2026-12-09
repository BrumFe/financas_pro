/**
 * Módulo de Versionamento e Build Automático
 * - Lê version.json (atualizado automaticamente pelo Git Hook local ou GitHub Actions)
 * - Atualiza automaticamente o badge no cabeçalho sempre que houver nova build
 */
(async function carregarVersaoEBuild() {
  const badge = document.getElementById('appVersionBadge');
  if (!badge) return;

  try {
    const resp = await fetch(`./version.json?t=${Date.now()}`, { cache: 'no-store' });
    if (resp.ok) {
      const info = await resp.json();
      const textoCommit = info.commit && info.commit !== 'local' ? ` (${info.commit})` : '';
      badge.textContent = `v${info.version} • build #${info.build}${textoCommit}`;
      badge.title = `Versão: ${info.version} | Build: #${info.build} | Atualizado: ${info.updatedAt || ''}`;
      return;
    }
  } catch (e) {
    // Fallback para abertura direta via file://
  }

  badge.textContent = 'v0.4.0 • build local';
})();
