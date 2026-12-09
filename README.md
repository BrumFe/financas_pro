# FinançasPro (v0.3.2)

Aplicativo web front-end (**100% client-side, zero dependências de backend ou servidor Python/Node**) para controle financeiro mensal. Funciona abrindo o `index.html` diretamente no navegador (`file://`), no **GitHub Pages** ou empacotado em **APK Android** (Capacitor / PWABuilder).

## Arquitetura Modular

```text
financas-pro/
├── index.html                  # Estrutura semântica e modais
├── manifest.json               # Configuração PWA
├── version.json                # Metadados de versão/build (SemVer)
├── css/
│   └── styles.css              # Estilos complementares ao Tailwind CSS
├── js/
│   ├── version-data.js         # Metadados embutidos em JS (funciona sem HTTP/Python)
│   ├── version.js              # Renderização do badge de versão no cabeçalho
│   ├── core/
│   │   ├── utils.js            # Formatação BRL, datas YYYY-MM e sanitização XSS
│   │   └── state.js            # Store centralizado (estado único da aplicação)
│   ├── services/
│   │   ├── storage-service.js  # Persistência localStorage, migração e backup JSON
│   │   ├── finance-engine.js   # Motor de recorrências, abatimentos e cálculos líquidos
│   │   └── csv-service.js      # Parser RFC-4180 (Nubank/Bancos) e regras automáticas
│   ├── ui/
│   │   ├── charts-ui.js        # Gráficos Chart.js (Divisão por Tipo e Balanço)
│   │   ├── modals-ui.js        # Controle dos modais (CSV, Pagamento, Regras)
│   │   └── render-ui.js        # Renderização reativa dos cards, Raio-X e tabela
│   └── app.js                  # Orquestrador principal e delegação de eventos
├── .github/workflows/
│   └── build-metadata.yml      # Atualiza version.json e js/version-data.js no push
├── scripts/
│   └── install-git-hook.sh     # Hook pre-commit local para incrementar build
└── CHANGELOG.md
```

## Como Usar Localmente

Basta dar duplo clique em `index.html` no Windows Explorer / Finder — **não é necessário rodar servidor Python, Node ou Live Server**.

## Publicar / Atualizar no GitHub como v0.3.2

```bash
git add .
git commit -m "fix(v0.3.2): refatora arquitetura modular e corrige funcionamento offline sem servidor"
git tag -a v0.3.2 -m "Release v0.3.2 - Correção de bugs e modularização"
git push origin main --follow-tags
```
