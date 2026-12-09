# Changelog

Todas as alterações notáveis deste projeto serão documentadas neste arquivo seguindo o padrão [Semantic Versioning](https://semver.org/).

## [0.2.0] - 2026-12-08
### Adicionado
- Sincronização automática entre a aba **Raio-X Fatura (CSV)** e o **Painel Mensal**, lançando o valor líquido da fatura no bloco *Cartões de Crédito* sem duplicar ao reimportar.
- Suporte completo ao formato de exportação CSV do Nubank (`date,title,amount` com valores entre aspas e vírgula decimal brasileira, ex: `"39,19"`).
- Tratamento inteligente de estornos (pré-autorizações estornadas como `- 18,88`) e ignorar automático de `Pagamento recebido` da fatura anterior.

## [0.1.0] - 2026-12-08
### Adicionado
- Estrutura modular inicial (`index.html`, `css/styles.css`, `js/storage.js`, `js/csv-analyzer.js`, `js/app.js`, `manifest.json`).
- Painel mensal consolidado por Tipo de Conta (*Cartões*, *Empréstimos*, *Casa & Apê*, *Terceiros*).
- Motor de recorrência programada (única, parcelada `X/N` e fixa contínua com encerramento).
- Gestão bidirecional de gastos de terceiros e memória do último mês acessado no `localStorage`.
