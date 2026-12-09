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
│   ├── csv-analyzer.js # Parser RFC-4180 de faturas CSV (Nubank) + auto-sync com o painel
│   └── app.js          # Regras de negócio, recorrências, cálculos líquidos e gráficos
├── CHANGELOG.md        # Histórico de versões (SemVer)
├── .gitignore
└── README.md
```

## Arquitetura de Dados (Contexto para Desenvolvimento Futuro / IAs)

1. **Chaves no `localStorage` (`js/storage.js`):**
   - `financas_pro_lancamentos_v4`: Array de objetos de lançamento.
   - `financas_pro_ultimo_mes_v4`: String `YYYY-MM` memorizando o último mês aberto pelo usuário.
   - `financas_pro_regras_csv_v4`: Array `{ palavra, categoria }` usado no parser CSV.
2. **Modelo de cada Lançamento:**
   ```json
   {
     "id": 1735689600000,
     "natureza": "despesa | receita | terceiro_no_meu_cartao",
     "descricao": "Fatura Nubank (Importada CSV)",
     "valor": 1035.55,
     "tipoConta": "Cartões | Empréstimos | Casa & Apê | Terceiros | Receita",
     "origem": "Nubank | Santander | Cartão do Pai | Débito / Pix | Outros",
     "mesInicio": "2027-01",
     "recorrencia": "unica | parcelada | fixa",
     "qtdParcelas": null,
     "mesFim": "2027-01",
     "importadoCSV": true
   }
   ```
3. **Parser CSV do Nubank (`js/csv-analyzer.js`):**
   - Lê colunas `date,title,amount` respeitando valores monetários entre aspas (`"39,19"`, `"- 18,88"`, `"- 1.715,54"`).
   - Ignora automaticamente `Pagamento recebido` da fatura anterior.
   - Abate valores negativos de estornos/cancelamentos para calcular o custo líquido real por categoria e contabiliza automaticamente no mês ativo do **Painel Mensal**.
