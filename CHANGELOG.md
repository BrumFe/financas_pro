# Changelog

Todas as alterações notáveis deste projeto serão documentadas neste arquivo seguindo o padrão [Semantic Versioning](https://semver.org/).

## [0.3.3] - 2026-12-08
### Adicionado e Corrigido
- **Piso Conservador Automático (R$ 4.227,31):** Pré-configurado com base nos demonstrativos da Vivo (sem extras/sobreaviso), aplicado automaticamente aos meses sem fechamento manual e editável globalmente para reajustes salariais.
- **Abertura Inteligente Pós-Dia 26:** Ao abrir o aplicativo a partir do dia 26 de cada mês, a competência já posiciona automaticamente no mês seguinte para o lançamento do fechamento do holerite.
- **Modal `+ Holerite & Entradas`:** Fechamento mensal detalhado (Salário Líquido Base + Sobreaviso/Extras/Noturno - Descontos Pontuais), botão *"Usar último holerite como base"* para clonagem em 1 clique e seção separada para Ganhos Sazonais (13º Salário, PLR/Bônus e Férias/Outros) com card anual próprio.
- **Blindagem no Raio-X:** O indicador de comprometimento calcula o peso das despesas diretamente sobre o Piso Conservador garantido, alertando se o orçamento cabe no salário base sem depender de plantões.
- **Correção de Metadados Offline:** Adicionado `js/version-data.js` e `version.json` para eliminar erro 404 na execução local (`file://`).

## [0.3.2] - 2026-12-08
### Corrigido e Refatorado
- **Funcionamento 100% Offline / Sem Servidor Local (`file://`):** Arquitetura modular em camadas (`core/`, `services/`, `ui/`), prevenção de XSS e ordenação cronológica.

## [0.3.0] - 2026-12-08
### Adicionado
- Painel unificado, Raio-X por categoria e baixa mensal de contas fixas.

## [0.2.0] - 2026-12-08
### Adicionado
- Parser CSV do Nubank (`date,title,amount`) com tratamento de estornos e ignorar de `Pagamento recebido`.
