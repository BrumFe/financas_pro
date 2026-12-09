(function atualizarBadgeVersao() {
  const badge = document.getElementById('appVersionBadge');
  const info = window.APP_VERSION_INFO;
  if (badge && info) {
    badge.textContent = `v${info.version} • build #${info.build}`;
  }
})();
