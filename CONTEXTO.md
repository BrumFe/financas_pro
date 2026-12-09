# CONTEXTO DO PROJETO — FinançasPro (Atualizado v0.3.3)

## 1. Visão Geral e Arquitetura
- **Objetivo:** Aplicativo web pessoal de controle financeiro mensal, fatura de cartão (CSV), fechamento de holerite e planejamento orçamentário baseado em piso salarial garantido.
- **Stack:** HTML5 + Tailwind CSS (via CDN) + JavaScript Vanilla (ES6+) + Chart.js (via CDN).
- **Restrição Crítica de Execução:** **100% client-side e offline (`file://`)**. Nunca usar `fetch()` para arquivos locais (evita erro de CORS ao abrir `index.html` direto no navegador) nem exigir build steps.
- **Persistência:** Exclusivamente via `localStorage` (`_v4`) + exportação/importação de Backup JSON completo.

## 2. Estrutura de Pastas (v0.3.3)
```text
financas_pro/
├── index.html                  # Layout principal (3 camadas) e modais
├── manifest.json               # Configuração PWA
├── version.json                # Metadados de versão/build
├── CONTEXTO.md                 # Arquivo de contexto rápido para novos chats
├── css/styles.css              # Scrollbar customizada e ajustes finos
├── js/
│   ├── version-data.js         # Metadados globais (window.APP_VERSION_INFO)
│   ├── version.js              # Atualiza badge #appVersionBadge no header
│   ├── core/
│   │   ├── utils.js            # Moeda BRL, competência YYYY-MM, abertura dia 26, escapeHTML
│   │   └── state.js            # Store centralizado (AppState)
│   ├── services/
│   │   ├── storage-service.js  # Chaves localStorage (_v4), piso, holerites, sazonais e backup
│   │   ├── finance-engine.js   # Motor de recorrências, piso/holerite, blindagem Raio-X
│   │   └── csv-service.js      # Parser RFC-4180 (Nubank/Bancos) e regras auto
│   ├── ui/
│   │   ├── charts-ui.js        # Gráficos Chart.js (Doughnut Tipos e Bar Balanço)
│   │   ├── modals-ui.js        # Controle dos modais (Holerite, CSV, Pagamento, Regras)
│   │   └── render-ui.js        # Renderização reativa dos cards, sazonal anual, Raio-X e tabela
│   └── app.js                  # Orquestrador de eventos e inicialização
└── .github/workflows/build-metadata.yml
```

## 3. Regras de Negócio Implementadas (v0.3.3)
1. **Piso Conservador Automático (`R$ 4.227,31`):** Pré-configurado em `StorageService.PISO_CONSERVADOR_PADRAO`. Aplicado automaticamente a todos os meses que não possuem entrada em `AppState.holeritesMensais[YYYY-MM]`. Editável globalmente no Modal `+ Holerite & Entradas`.
2. **Abertura Inteligente Pós-Dia 26:** `Utils.obterCompetenciaInicialInteligente()` verifica `dia >= 26` e posiciona `AppState.mesSelecionado` no mês seguinte (`YYYY-MM + 1`) ao abrir o app.
3. **Modal `+ Holerite & Entradas`:**
   - *Holerite Mensal:* `salarioBase + extrasSobreaviso - descontosPontuais`, com botão *"Usar último holerite como base"* para clonar o fechamento anterior.
   - *Ganhos Sazonais Separados:* `decimoTerceiro`, `plrBonus` e `feriasOutros` armazenados em `AppState.ganhosSazonais[YYYY]` e exibidos no card anual próprio sem distorcer a média mensal.
4. **Blindagem no Raio-X:** `FinanceEngine.calcularResumoMensal()` calcula `percentualComprometidoPiso = Math.round((custoRealMes / pisoGarantido) * 100)` e exibe no banner `#bannerBlindagemPiso` se o orçamento cabe dentro do salário base sem depender de plantões.
5. **Fatura CSV:** Ignora linhas com `"pagamento recebido"`, abate estornos negativos e permite marcar compras como `terceiroNoCartao`.
