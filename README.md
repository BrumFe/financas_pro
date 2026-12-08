# FinançasPro

Aplicativo web front-end (100% client-side) para controle financeiro mensal, projetado para rodar no navegador, no **GitHub Pages** ou ser empacotado em **APK Android** (via Capacitor ou PWABuilder).

## Estrutura de Pastas

```text
financas-pro/
├── index.html          # Estrutura HTML principal (Painel Mensal + Aba Raio-X CSV)
├── manifest.json       # Configuração PWA (preparado para gerar APK)
├── css/
│   └── styles.css      # Ajustes visuais, scrollbar e responsividade mobile
├── js/
│   ├── storage.js      # Camada de persistência (localStorage) e backup JSON
│   ├── csv-analyzer.js # Parser de faturas CSV e motor de regras por palavras-chave
│   └── app.js          # Regras de negócio, recorrências, cálculos líquidos e gráficos
├── .gitignore
└── README.md
```

## Arquitetura de Dados (Contexto para Desenvolvimento Futuro / IAs)

Se você continuar evoluindo este projeto com qualquer IA, informe este contrato de dados:

1. **Chaves no `localStorage` (`js/storage.js`):**
   - `financas_pro_lancamentos_v4`: Array de objetos de lançamento.
   - `financas_pro_ultimo_mes_v4`: String `YYYY-MM` memorizando o último mês aberto pelo usuário.
   - `financas_pro_regras_csv_v4`: Array `{ palavra, categoria }` usado no parser CSV.
2. **Modelo de cada Lançamento:**
   ```json
   {
     "id": 1735689600000,
     "natureza": "despesa | receita | terceiro_no_meu_cartao",
     "descricao": "Seguro (Cartão do Pai)",
     "valor": 134.00,
     "tipoConta": "Cartões | Empréstimos | Casa & Apê | Terceiros | Receita",
     "origem": "Nubank | Santander | Cartão do Pai | Débito / Pix | Outros",
     "mesInicio": "2027-01",
     "recorrencia": "unica | parcelada | fixa",
     "qtdParcelas": 10,
     "mesFim": "2027-10"
   }
   ```
3. **Regra de Cálculo Líquido:**
   - Lançamentos com `natureza === "terceiro_no_meu_cartao"` são subtraídos do bloco **Cartões** e do **Custo Real do Mês**, evitando distorção na sobra mensal.
   - A projeção de parcelas é calculada dinamicamente comparando o índice numérico do mês selecionado (`ano * 12 + (mes - 1)`) entre `mesInicio` e `mesFim`.

## Como Gerar APK Android no Futuro

Como os arquivos já estão separados sem dependências de build complexo:
- **Via PWABuilder:** Ative o GitHub Pages no repositório, copie o link gerado e cole em `pwabuilder.com` para baixar o `.apk`.
- **Via Capacitor (Offline):** Copie os arquivos para a pasta `www/` de um projeto Capacitor e execute `npx cap add android` + `npx cap sync`.
