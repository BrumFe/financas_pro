# FinançasPro (v0.3.3)

Aplicativo web front-end (**100% client-side, zero dependências de backend ou servidor Python/Node**) para controle financeiro mensal. Funciona abrindo o `index.html` diretamente no navegador (`file://`), no **GitHub Pages** ou empacotado em **APK Android** (Capacitor / PWABuilder).

## Recursos Principais (v0.3.3)
- **Piso Conservador Automático (R$ 4.227,31):** Receita base garantida aplicada automaticamente aos meses futuros, com opção de editar o piso global em caso de reajuste.
- **Abertura Inteligente após o Dia 26:** Posiciona automaticamente no mês seguinte a partir do dia 26 para lançamento do holerite.
- **Modal `+ Holerite & Entradas`:** Fechamento mensal (Base + Extras/Sobreaviso - Descontos Pontuais), clonagem do último holerite em 1 clique e controle separado de ganhos sazonais anuais (13º, PLR, Férias).
- **Blindagem no Raio-X:** Comprometimento orçamentário calculado diretamente sobre o piso garantido.
- **Parser CSV Inteligente (Nubank / Bancos):** Categorização automática por regras, abatimento de estornos e separação de gastos de terceiros.

## Como Usar Localmente
Basta dar duplo clique em `index.html` — **não é necessário rodar servidor Python, Node ou Live Server**.
