# Changelog

Todas as alterações notáveis deste projeto serão documentadas neste arquivo seguindo o padrão [Semantic Versioning](https://semver.org/).

## [0.4.0] - 2026-12-08
### Adicionado
- **Tela Única Consolidada:** Unificação do Painel Mensal e do Raio-X da Fatura CSV em uma única interface sem troca de abas.
- **Raio-X por Categoria de Consumo:** Cards interativos no painel principal somando gastos da fatura CSV e contas manuais/fixas por categoria, com filtro por clique.
- **Contas Fixas com Baixa Mensal (`Pendente` vs `Pago`):** Controle mensal de contas recorrentes (luz, água, internet, parcela apê) permitindo confirmar o valor real pago no mês sem alterar a previsão dos meses seguintes, além do card **Falta Pagar no Mês**.
- **Edição Inline de Categoria com Aprendizado Automático:** Trocar a categoria de uma compra CSV sugere salvar uma regra permanente com um clique.
- **Abatimento de Terceiros Item a Item no CSV:** Botão *"É de terceiro"* direto nas compras importadas do cartão para abater da fatura líquida e somar em Terceiros.
- **Filtros Rápidos:** Alternância instantânea entre *Ver Tudo*, *Falta Pagar*, *Fixas & Parcelas*, *Itens Fatura CSV* e *Terceiros*.

## [0.3.0] - 2026-12-08
### Adicionado
- Exibição automática de versão e número de build no cabeçalho (`version.json` + `js/version.js`).

## [0.2.0] - 2026-12-08
### Adicionado
- Parser CSV do Nubank (`date,title,amount`) com tratamento de estornos e ignorar de `Pagamento recebido`.

## [0.1.0] - 2026-12-08
### Adicionado
- Estrutura modular inicial, painel mensal consolidado e motor de recorrências.
