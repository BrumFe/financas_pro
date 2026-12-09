# Changelog — FinançasPro

## [0.4.0] - 2026-12-09
### Corrigido
- **Contabilidade de Terceiros:** Compras de terceiros no cartão agora são isoladas antes da soma de `Falta Pagar` e `Já Pago`, evitando distorção no saldo a pagar do usuário.
- **Persistência da Competência:** `StorageService.obterMesInicial()` agora respeita o último mês selecionado (`ULTIMO_MES`), com botão rápido `Hoje` para retornar à abertura inteligente pós-dia 26.
- **Reset de Formulário:** Cadastro de novos lançamentos agora restaura estados `disabled` e visibilidade de parcelas corretamente após o submit.
- **Pagamento com Valor Zero:** Baixa de contas variáveis agora aceita `R$ 0,00` (isenção/desconto total no mês) sem reverter ao valor previsto.
- **Classes Tailwind v3:** Substituídas classes `backdrop-blur-xs` e `shadow-xs` por `backdrop-blur-sm` e `shadow-sm` para funcionamento correto via CDN.

### Adicionado
- **Navegação Rápida de Mês (`◀` / `▶` / `Hoje`):** Troca de competência em 1 clique no cabeçalho.
- **Busca Instantânea na Tabela:** Filtro por descrição em tempo real.
- **Prevenção de Duplicidade CSV:** Ignora linhas idênticas (`data + título + valor`) já existentes no mesmo mês e cartão.
- **Proteção contra Edição Manual:** Novas regras CSV não sobrescrevem itens cuja categoria foi editada manualmente (`categoriaManual`).
- **Regex de Palavra Inteira:** Evita falsos positivos para termos curtos (ex: `99`) nas regras automáticas.
- **Seletor Padronizado no Modal de Regras:** Evita criação de categorias duplicadas por erro de digitação.
- **Atalhos de Modal & Lembrete de Backup:** Fechamento com tecla `Esc` / clique no fundo e alerta discreto após 30 dias sem backup JSON.
