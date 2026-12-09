# Changelog

Todas as alterações notáveis deste projeto serão documentadas neste arquivo seguindo o padrão [Semantic Versioning](https://semver.org/).

## [0.3.2] - 2026-12-08
### Corrigido e Refatorado
- **Funcionamento 100% Offline / Sem Servidor Local (`file://`):** Eliminada a dependência de `fetch('./version.json')` que causava erro CORS ao abrir o `index.html` diretamente no navegador sem servidor HTTP/Python. O metadado de versão agora é carregado via `js/version-data.js` e sincronizado automaticamente pelo GitHub Actions e hook local.
- **Arquitetura Modular Profissional:** Separação clara de responsabilidades em camadas (`core/`, `services/`, `ui/`), eliminando acoplamento entre DOM, estado e regras de negócio.
- **Prevenção de XSS e Bugs de Escape:** Sanitização HTML (`escapeHTML`) nas descrições e regras CSV, e uso de `data-*` attributes no lugar de strings interpoladas em `onclick` (corrigindo quebra com apóstrofos em nomes de categorias/estabelecimentos).
- **Ordenação Cronológica e Consistência de Filtros:** Ordenação automática por dia de vencimento/data na tabela e sincronização do estado de filtros e tema antes da renderização.

## [0.3.1] - 2026-12-08
### Corrigido
- Ajustes pontuais de layout e sincronização da base funcional.

## [0.3.0] - 2026-12-08
### Adicionado
- Exibição automática de versão e número de build no cabeçalho.

## [0.2.0] - 2026-12-08
### Adicionado
- Parser CSV do Nubank (`date,title,amount`) com tratamento de estornos e ignorar de `Pagamento recebido`.

## [0.1.0] - 2026-12-08
### Adicionado
- Estrutura modular inicial, painel mensal consolidado e motor de recorrências.
