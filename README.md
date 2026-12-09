# FinançasPro (`v0.3.1`)

Painel financeiro unificado com controle de contas fixas, importação de fatura CSV, piso salarial conservador e fechamento mensal de holerite.

## Estrutura do Projeto

```text
├── index.html                  # Entrada principal (GitHub Pages)
├── version.json                # Metadados de versão e build
├── README.md                   # Documentação da arquitetura
├── src/
│   ├── css/
│   │   ├── tokens.css          # Variáveis de tema, cores e tipografia
│   │   ├── layout.css          # Grid principal, topbar e cards de KPI
│   │   └── components.css      # Tabelas, barras de progresso e modais
│   └── js/
│       ├── config.js           # Constantes e configurações padrão (piso salarial)
│       ├── storage.js          # Persistência localStorage e importação/exportação JSON
│       ├── domain.js           # Regras de cálculo (holerite dia 26, piso, sazonais)
│       ├── ui.js               # Renderização do DOM, gráficos e modais
│       └── main.js             # Inicialização e event listeners
├── scripts/
│   └── install-git-hook.sh     # Hook local para incrementar build automaticamente
└── .github/
    └── workflows/
        └── build-meta.yml      # Atualização automática de build no GitHub Actions
```
