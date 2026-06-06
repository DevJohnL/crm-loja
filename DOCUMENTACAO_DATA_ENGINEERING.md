# Documentação Técnica — Data Engineering & IA

> Pipeline analítico do CRM/ERP de loja: extração do MySQL transacional, transformação em camadas (bronze → ouro) e exposição dos dados para um agente de IA consultável pelo frontend.
> A aplicação transacional (front + back) está documentada em [DOCUMENTACAO_TECNICA.md](./DOCUMENTACAO_TECNICA.md).

---

## 1. O Problema que Esta Camada Resolve

O banco MySQL do ERP é otimizado para **OLTP** (vendas, estoque, caixa em tempo real). Rodar análises pesadas direto nele traria dois problemas:

1. **Concorrência**: queries analíticas (agregações sobre todo o histórico de vendas) competiriam com o PDV em operação.
2. **Modelagem**: o schema normalizado do Prisma não é amigável para perguntas de negócio ("quais produtos repor?", "quem são meus melhores clientes?").

A solução é um **pipeline ELT local** que copia os dados para um banco analítico (**DuckDB**) e os modela em views de negócio, sobre as quais um **agente de IA** responde perguntas em português — integrado ao ChatWidget do frontend.

---

## 2. Arquitetura do Pipeline

```
MySQL (loja)  ──►  extract.py (dlt)  ──►  DuckDB — camada_bronze (dados crus)
                                              │
                                              ▼
                                     dbt (transformacoes_erp)
                                              │
                                              ▼
                                  DuckDB — camada ouro (views de negócio)
                                              │
                          ┌───────────────────┴───────────────────┐
                          ▼                                       ▼
              api_ia.py (FastAPI + Gemini)            agente_erp.py (CrewAI + Ollama)
                          │
                          ▼
              Frontend → ChatWidget (porta 5173 → 8000)

        Orquestração: orquestrador.py (Dagster) — extract ➜ dbt run
```

---

## 3. Divisão de Pastas

```
data-engeneering/
├── extract.py                       # EL: MySQL → DuckDB (dlt), camada bronze
├── orquestrador.py                  # Dagster: assets extract → transform
├── agente_erp.py                    # Agente CrewAI com LLM local (Ollama/llama3)
├── api_ia.py                        # FastAPI: POST /perguntar (Gemini 2.5 Flash)
├── erp_analitico.duckdb             # Banco analítico em arquivo (~7 MB)
├── logs/                            # Logs de execução
├── venv/                            # Virtualenv Python
└── transformacoes_erp/              # Projeto dbt
    ├── dbt_project.yml              # Configuração do projeto (paths, materialização)
    ├── profiles.yml                 # Conexão com o DuckDB
    ├── README.md
    └── models/
        ├── sources.yml              # Declara tabelas bronze como sources
        ├── view_vendas_diarias.sql
        ├── view_estoque_critico.sql
        ├── view_produtos_mais_vendidos.sql
        └── view_resumo_clientes.sql
```

---

## 4. Etapas do Pipeline

### 4.1 Extração — `extract.py` (dlt)

- **Ferramenta:** [`dlt`](https://dlthub.com) (data load tool).
- **Origem:** MySQL `loja` via `mysql+pymysql://` — tabelas `Customer`, `Product`, `Sale`, `SaleItem`, `StockMovement`.
- **Destino:** DuckDB local (`erp_analitico.duckdb`), schema **`camada_bronze`**.
- **Filosofia:** bronze = cópia crua, sem transformações — fidelidade à origem e reprocessamento barato.

### 4.2 Transformação — dbt (`transformacoes_erp/`)

- **Ferramenta:** `dbt-core` + adapter `dbt-duckdb`.
- **Materialização:** **views** (dados pequenos; views são sempre frescas em relação ao bronze e não custam armazenamento).
- **Sources:** definidos em `models/sources.yml` apontando para a camada bronze.

| View (camada ouro) | Pergunta de negócio |
|---|---|
| `view_vendas_diarias` | Faturamento por dia, ticket médio |
| `view_estoque_critico` | Produtos abaixo do estoque mínimo + quantidade a repor |
| `view_produtos_mais_vendidos` | Ranking de produtos por volume vendido |
| `view_resumo_clientes` | Total gasto por cliente, última compra |

### 4.3 Orquestração — `orquestrador.py` (Dagster)

Dois **assets** com dependência explícita:

1. `extrair_dados_erp` → executa o pipeline dlt (`extract.py`).
2. `transformar_dados_ouro` → executa `dbt run` (depende do anterior).

O Dagster garante ordem, observabilidade e re-execução das etapas.

### 4.4 Camada de IA

#### `api_ia.py` — FastAPI (porta 8000) — *usado em produção pelo frontend*

- **LLM:** Gemini 2.5 Flash (nuvem).
- **Endpoint:** `POST /perguntar` — recebe pergunta em português, retorna JSON com a resposta do agente.
- **Tools:** consultas SQL **read-only** sobre `view_estoque_critico`, `view_vendas_diarias` e `view_resumo_clientes`.
- **CORS:** liberado para `http://localhost:5173` (ChatWidget do frontend).

#### `agente_erp.py` — CrewAI + Ollama — *variante 100% local*

- **LLM:** `llama3` rodando em container Docker (Ollama, porta 11434, iniciado pelo `start-stack.ps1`).
- **Tool SQL:** consulta o DuckDB em modo read-only.
- **Caso de uso:** relatório de reposição — top 3 produtos por `quantidade_para_repor`, com estimativa de impacto financeiro.

---

## 5. Escolhas Técnicas e Justificativas

| Escolha | Alternativa descartada | Por quê |
|---|---|---|
| **DuckDB** como warehouse | Postgres/BigQuery/Snowflake | Banco colunar OLAP em **arquivo único**, sem servidor, zero custo — perfeito para volume de loja única e roda na mesma máquina |
| **dlt** para extração | Scripts SQL manuais / Airbyte | Schema inference automático, carga idempotente e código Python mínimo |
| **dbt** para transformação | SQL ad-hoc / pandas | Transformações versionadas, declarativas, com lineage (`sources.yml`) e testáveis |
| **Arquitetura medalhão (bronze → ouro)** | Transformar na extração | Separa fidelidade (bronze) de modelagem de negócio (ouro); reprocessar é só rodar `dbt run` |
| **Views** em vez de tabelas materializadas | `table`/`incremental` | Volume pequeno; views ficam sempre sincronizadas com o bronze sem custo de refresh |
| **Dagster** para orquestração | cron / Airflow | Modelo de *software-defined assets* casa com o grafo extract→dbt; Airflow seria peso desnecessário |
| **Banco analítico separado do MySQL** | Consultar o OLTP direto | Isola a carga analítica do PDV e permite modelagem dedicada |
| **Agente IA com tools SQL read-only** | Dar acesso de escrita ao LLM | O LLM apenas *consulta* views curadas — sem risco de mutação de dados e com respostas ancoradas em dados reais |
| **Dois LLMs (Gemini nuvem / Ollama local)** | Um só provedor | Gemini 2.5 Flash dá qualidade/latência para o chat do frontend; Ollama/llama3 garante opção offline e sem custo |

---

## 6. Dependências Python (`venv/`)

```
dlt            # extração MySQL → DuckDB
duckdb         # banco analítico
dbt-core       # transformações
dbt-duckdb     # adapter dbt para DuckDB
dagster        # orquestração
fastapi        # API do agente de IA
crewai         # framework de agentes
langchain      # tooling LLM
```

---

## 7. Como Rodar

```powershell
# Stack completa (inclui Ollama e a API de IA na porta 8000)
.\start-stack.ps1
```

Manual:

```powershell
cd data-engeneering
.\venv\Scripts\Activate.ps1

python extract.py                          # 1. MySQL → bronze
cd transformacoes_erp; dbt run; cd ..      # 2. bronze → ouro (views)
# ou as duas etapas via Dagster:
dagster dev -f orquestrador.py

uvicorn api_ia:app --port 8000             # 3. API de IA para o ChatWidget
```

---

## 8. Limitações e Próximos Passos

- **Carga full (não incremental)**: a cada execução o bronze é recarregado por completo — ok para o volume atual; migrar para carga incremental do dlt quando crescer.
- **Sem agendamento**: o pipeline roda sob demanda; um schedule no Dagster resolveria a atualização periódica.
- **Sem testes dbt**: adicionar testes de `not_null`/`unique` nas chaves das views.
- **Credenciais hardcoded** nos scripts (`extract.py`, `api_ia.py`): mover para variáveis de ambiente / `.env`.
- **DuckDB single-writer**: pipeline e API compartilham o mesmo arquivo — a API deve abrir o banco em read-only para evitar lock.
