# CONTEXTO DO PROJETO — FinançasPro (Atualizado v0.4.0)

## 1. Visão Geral e Arquitetura
- **Objetivo:** Aplicativo web pessoal de controle financeiro mensal, fatura de cartão (CSV), fechamento de holerite e planejamento orçamentário baseado em piso salarial garantido.
- **Stack:** HTML5 + Tailwind CSS (v3 via CDN) + JavaScript Vanilla (ES6+) + Chart.js (via CDN).
- **Restrição Crítica de Execução:** **100% client-side e offline (`file://`)**. Nunca usar `fetch()` para arquivos locais (evita erro de CORS ao abrir `index.html` direto no navegador) nem exigir build steps.
- **Persistência:** Exclusivamente via `localStorage` (`_v4`) com gravação protegida (`_gravarSeguro`) + exportação/importação de Backup JSON completo.

## 2. Estrutura de Pastas (v0.4.0)
```text
financas_pro/
├── index.html                  # Layout principal (3 camadas) e modais
├── manifest.json               # Configuração PWA
├── version.json                # Metadados de versão/build
├── CONTEXTO.md                 # Arquivo de contexto rápido para novos chats
├── CHANGELOG.md                # Histórico de evoluções
├── README.md                   # Instruções de uso
├── css/styles.css              # Scrollbar customizada e ajustes finos
├── js/
│   ├── version-data.js         # Metadados globais (window.APP_VERSION_INFO)
│   ├── version.js              # Atualiza badge #appVersionBadge no header
│   ├── core/
│   │   ├── utils.js            # Moeda BRL, competência YYYY-MM, abertura dia 26, extração de dia e escapeHTML
│   │   └── state.js            # Store centralizado reativo (AppState + Observer)
│   ├── services/
│   │   ├── storage-service.js  # Chaves localStorage (_v4), gravação segura, piso, holerites, sazonais e backup
│   │   ├── finance-engine.js   # Motor puro de recorrências, piso/holerite, blindagem Raio-X e filtros
│   │   └── csv-service.js      # Parser RFC-4180, deduplicação, regex para termos curtos e regras auto
│   ├── ui/
│   │   ├── charts-ui.js        # Gráficos Chart.js (Doughnut Tipos e Bar Balanço)
│   │   ├── modals-ui.js        # Controle dos modais (Holerite, CSV, Pagamento, Regras)
│   │   └── render-ui.js        # Renderização reativa dos cards, sazonal anual, Raio-X e tabela
│   └── app.js                  # Orquestrador de eventos, atalhos (Esc) e inicialização
└── scripts/install-git-hook.sh
```

## 3. Modelo de Dados (`lancamento`)
```js
{
  id: Number,                   // Timestamp único
  natureza: 'despesa' | 'receita' | 'terceiro_no_meu_cartao',
  descricao: String,
  valor: Number,                // Valor base previsto (pode ser negativo em estornos CSV)
  tipoConta: 'Casa & Apê' | 'Cartões' | 'Empréstimos' | 'Terceiros' | 'Receita',
  categoria: String,            // Uma das CATEGORIAS_PADRAO ou 'Salário & Entradas'
  categoriaManual: Boolean,     // Se true, regras CSV não sobrescrevem
  origem: String,               // 'Débito / Pix' | 'Nubank' | 'Santander' | 'Cartão do Pai' | 'Outros'
  mesInicio: 'YYYY-MM',
  recorrencia: 'fixa' | 'unica' | 'parcelada',
  qtdParcelas: Number | null,
  mesFim: 'YYYY-MM' | null,
  diaVencimento: Number | null,
  importadoCSV: Boolean,
  dataCompra: String | null,    // ISO YYYY-MM-DD ou DD/MM/YYYY
  terceiroNoCartao: Boolean,
  pagamentosPorMes: {
    'YYYY-MM': { pago: Boolean, valorPago: Number }
  }
}
```
