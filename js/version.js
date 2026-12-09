/**
 * Módulo de Versionamento e Build (100% compatível com file:// sem servidor HTTP/Python)
 */
(function renderizarVersaoEBuild() {
  const badge = document.getElementById('appVersionBadge');
  if (!badge) return;

  const info = window.APP_VERSION_INFO || {
    version: '0.3.2',
    build: 'local',
    commit: 'local',
    updatedAt: ''
  };

  const textoCommit = info.commit && info.commit !== 'local' ? ` (${info.commit})` : '';
  badge.textContent = `v${info.version} • build #${info.build}${textoCommit}`;
  badge.title = `Versão: ${info.version} | Build: #${info.build}${info.updatedAt ? ` | Atualizado: ${info.updatedAt}` : ''}`;
})();
