# Documentação Técnica — CRM / ERP de Loja (Frontend & Backend)

> Sistema de gestão para loja física com PDV (ponto de venda), controle de caixa, estoque, clientes, fornecedores e dashboard analítico.
> A camada de dados/IA está documentada separadamente em [DOCUMENTACAO_DATA_ENGINEERING.md](./DOCUMENTACAO_DATA_ENGINEERING.md).

---

## 1. O Problema que o Projeto Resolve

Lojas físicas de pequeno/médio porte normalmente operam com processos manuais ou sistemas fragmentados:

- **Vendas sem rastreabilidade** — caderno, planilha ou maquininha isolada, sem vínculo com estoque.
- **Estoque desatualizado** — entradas e saídas não registradas geram ruptura (falta de produto) ou capital parado.
- **Caixa sem reconciliação** — não há comparação entre o valor que *deveria* estar na gaveta e o valor *contado* no fechamento.
- **Ausência de visão gerencial** — faturamento, ticket médio e produtos mais vendidos não são conhecidos.

O projeto resolve isso com um **ERP web integrado**, onde uma única venda no PDV atualiza, de forma **atômica e transacional**: o registro da venda, a baixa de estoque e o movimento de caixa.

### Fluxo operacional típico

1. **Abertura do caixa** com valor inicial de troco.
2. **Vendas no PDV**: busca de produto → carrinho → pagamento (Dinheiro/Débito/Crédito/PIX) → estoque baixa automaticamente.
3. **Entradas de estoque** vinculadas a fornecedor.
4. **Sangria/Suprimento** durante o dia.
5. **Fechamento do caixa**: sistema compara valor esperado × valor contado e aponta a diferença.
6. **Dashboard**: faturamento, top produtos, formas de pagamento, alertas de estoque crítico.

---

## 2. Visão Geral da Arquitetura

```
┌─────────────────────┐        ┌─────────────────────┐        ┌──────────────┐
│  Frontend (SPA)     │  HTTP  │  Backend (REST API) │ Prisma │   MySQL      │
│  React + Vite + MUI │ ─────► │  Express + TS + Zod │ ─────► │  database:   │
│  porta 5173         │  JSON  │  porta 3333         │        │  loja        │
└─────────────────────┘        └─────────────────────┘        └──────────────┘
```

- **Monorepo** com npm workspaces (`package.json` na raiz) contendo `backend/` e `frontend/`.
- Scripts PowerShell (`start-stack.ps1` / `stop-stack.ps1`) sobem/derrubam a stack completa em ambiente local.
- Sem autenticação (uso local/desenvolvimento) e sem CI/CD configurado por enquanto.

---

## 3. Divisão de Pastas

```
CRM/
├── backend/                       # API REST (Node.js + Express + Prisma)
│   ├── src/
│   │   ├── app.ts                 # Configuração do Express (middlewares, rotas)
│   │   ├── server.ts              # Entry point (sobe o servidor HTTP)
│   │   ├── prisma.ts              # Instância única do cliente Prisma
│   │   ├── config/env.ts          # Leitura e validação de variáveis de ambiente
│   │   ├── lib/
│   │   │   ├── httpError.ts       # Classe de erro HTTP padronizada
│   │   │   └── serialize.ts       # Serialização de Decimal para JSON
│   │   ├── middlewares/
│   │   │   └── errorHandler.ts    # Tratamento global de erros
│   │   └── modules/               # Módulos de negócio (routes → service → Prisma)
│   │       ├── customers/         # Clientes (PF/PJ)
│   │       ├── products/          # Produtos (SKU, preços, estoque)
│   │       ├── categories/        # Categorias de produtos
│   │       ├── suppliers/         # Fornecedores
│   │       ├── stock/             # Movimentações de estoque
│   │       ├── cash/              # Sessões e movimentos de caixa
│   │       ├── sales/             # Vendas (PDV) — lógica transacional
│   │       └── dashboard/         # KPIs e relatórios
│   └── prisma/
│       ├── schema.prisma          # Modelo de dados (fonte da verdade)
│       ├── migrations/            # Histórico de evolução do schema
│       └── seed.ts                # Dados iniciais
│
├── frontend/                      # SPA (React + Vite + MUI)
│   └── src/
│       ├── main.tsx               # Entry point React
│       ├── App.tsx                # Definição de rotas (React Router)
│       ├── types.ts               # Interfaces TypeScript compartilhadas
│       ├── pages/                 # Uma pasta por módulo de tela
│       │   ├── caixa/             # PDV + sessão de caixa
│       │   ├── clientes/          # CRUD de clientes
│       │   ├── produtos/          # Catálogo e cadastro
│       │   ├── categorias/
│       │   ├── fornecedores/
│       │   ├── estoque/           # Movimentações
│       │   ├── pedidos/           # Histórico de vendas + cancelamento
│       │   └── dashboard/         # Gráficos e KPIs
│       ├── components/
│       │   ├── Layout.tsx         # Menu lateral + header
│       │   ├── ChatWidget.tsx     # Chat com agente de IA (API de dados)
│       │   ├── ConfirmDialog.tsx
│       │   └── SnackbarProvider.tsx
│       └── lib/
│           ├── api.ts             # Cliente Axios configurado
│           └── format.ts          # Formatação (BRL, labels)
│
├── data-engeneering/              # Pipeline de dados + IA (doc separada)
├── start-stack.ps1                # Sobe MySQL/Ollama/API IA/backend/frontend
├── stop-stack.ps1
├── package.json                   # Workspaces do monorepo
└── README.md
```

---

## 4. Frontend

### 4.1 Stack

| Tecnologia | Versão | Papel |
|---|---|---|
| **React** | 18.3 | Biblioteca de UI |
| **Vite** | 6.3 | Build tool e dev server |
| **TypeScript** | 5.8 | Tipagem estática |
| **Material-UI (MUI)** | 6.4 | Componentes visuais + Emotion (CSS-in-JS) |
| **React Router DOM** | 6.30 | Roteamento client-side |
| **TanStack Query (React Query)** | 5.76 | Cache e estado de dados de servidor |
| **Axios** | 1.9 | Cliente HTTP |
| **Recharts** | 2.15 | Gráficos do dashboard |

### 4.2 Rotas principais

| Rota | Tela |
|---|---|
| `/` | Dashboard (KPIs, gráficos) |
| `/caixa` | PDV — ponto de venda |
| `/caixa/sessao` | Abertura/fechamento de caixa |
| `/clientes`, `/clientes/novo`, `/clientes/:id` | CRUD de clientes |
| `/produtos`, `/produtos/novo`, `/produtos/:id` | Catálogo de produtos |
| `/categorias` | Categorias |
| `/fornecedores` | Fornecedores |
| `/pedidos`, `/pedidos/:id` | Histórico de vendas e cancelamento |
| `/estoque/movimentacoes` | Entradas/saídas de estoque |

### 4.3 Escolhas técnicas (frontend)

- **Vite em vez de CRA/Webpack**: dev server com HMR instantâneo e build rápido — adequado a um SPA de porte médio.
- **TanStack Query em vez de Redux**: praticamente todo o estado da aplicação é *server state* (listas de produtos, vendas, caixa). React Query elimina boilerplate de stores, oferece cache, invalidação e refetch automáticos — essencial em telas como o PDV, onde estoque/caixa mudam a cada venda.
- **MUI**: biblioteca de componentes madura com DataGrid, Dialogs e formulários prontos, permitindo focar nas regras de negócio em vez de CSS.
- **Organização por página/módulo** (`pages/caixa`, `pages/produtos`...): espelha os módulos do backend, facilitando localizar o par tela ↔ endpoint.
- **`lib/api.ts` centralizado**: única instância Axios com base URL e tratamento de erros — nenhuma página faz `fetch` direto.
- **`types.ts` compartilhado**: interfaces alinhadas aos schemas Zod/Prisma do backend.
- **ChatWidget desacoplado**: o chat de IA consome a API analítica (porta 8000, FastAPI) e não a API transacional — falha da IA nunca afeta a operação da loja.

---

## 5. Backend

### 5.1 Stack

| Tecnologia | Versão | Papel |
|---|---|---|
| **Node.js + TypeScript** | — | Runtime e linguagem |
| **Express** | 5.1 | Framework HTTP |
| **Prisma ORM** | 6.8 | Acesso a dados, migrations, tipagem |
| **MySQL** | 8.0 | Banco transacional (database `loja`) |
| **Zod** | 3.24 | Validação de payloads de entrada |
| **CORS** | 2.8 | Liberação do frontend (5173) |

### 5.2 Arquitetura em módulos

Cada módulo segue o padrão **`routes.ts` → `schema.ts` (Zod) → `service.ts` → Prisma**:

- **routes**: define endpoints e faz o parse/validação do request.
- **schema**: schemas Zod (validação + inferência de tipos).
- **service**: regras de negócio e acesso ao banco.

Erros fluem por `lib/httpError.ts` até o `middlewares/errorHandler.ts`, que padroniza as respostas de erro.

### 5.3 Principais endpoints

| Endpoint | Método | Descrição |
|---|---|---|
| `/api/health` | GET | Health check |
| `/api/customers` | GET/POST/PUT/DELETE | CRUD de clientes |
| `/api/products` | GET/POST/PUT/DELETE | CRUD de produtos |
| `/api/products/search?q=` | GET | Busca rápida (PDV) |
| `/api/stock` | POST | Entrada / saída / ajuste de estoque |
| `/api/sales` | POST | Cria venda (transacional) |
| `/api/sales/:id/cancel` | PATCH | Cancela venda (estorna estoque/caixa) |
| `/api/cash` | GET/POST | Abertura, fechamento, sangria, suprimento |
| `/api/dashboard/*` | GET | KPIs e relatórios |

### 5.4 Modelo de dados (Prisma — `backend/prisma/schema.prisma`)

| Entidade | Descrição |
|---|---|
| `Customer` | Cliente PF/CNPJ (`PersonType`), documento, endereço, contato |
| `Product` | SKU, barcode, preço de custo/venda, estoque atual, estoque mínimo |
| `Category` | Categoria de produto |
| `Supplier` | Fornecedor (CNPJ, contato) |
| `Sale` | Cabeçalho da venda: cliente, forma de pagamento, subtotal, desconto |
| `SaleItem` | Item da venda com **snapshot** do preço unitário |
| `StockMovement` | Histórico de entrada/saída/ajuste com custo unitário |
| `CashSession` | Sessão de caixa: valor de abertura, esperado × contado |
| `CashMovement` | ABERTURA, VENDA, ESTORNO, SANGRIA, SUPRIMENTO, FECHAMENTO |

### 5.5 Regras de negócio críticas

1. **Venda é atômica**: `Sale` + `SaleItem[]` + `StockMovement` + `CashMovement` são criados em uma única transação Prisma — ou tudo, ou nada.
2. **Somente dinheiro impacta o saldo físico do caixa**; cartão/PIX são registrados na venda, mas não alteram a gaveta.
3. **Snapshot de preço**: `SaleItem.unitPrice` congela o preço no momento da venda — alterar o produto depois não reescreve o histórico.
4. **Valores monetários como `Decimal(10,2)`** no banco e tratados com aritmética segura no backend (nunca `float`).
5. **Estoque baixa automaticamente** na venda; cancelamento estorna estoque e, se a venda foi em dinheiro, lança ESTORNO no caixa.
6. **Soft delete de produtos**: produto com venda registrada nunca é apagado, apenas inativado (preserva integridade do histórico).

### 5.6 Escolhas técnicas (backend)

- **Prisma em vez de SQL cru/Knex**: schema declarativo como fonte da verdade, migrations versionadas, client totalmente tipado e API de transações (`$transaction`) que viabiliza a atomicidade da venda.
- **Zod na borda da API**: nenhum payload chega ao service sem validação; os tipos inferidos do schema eliminam duplicação entre validação e tipagem.
- **MySQL** como banco transacional: ACID, maduro, e já disponível como serviço local (MySQL80).
- **Arquitetura modular por domínio** (em vez de camadas globais controllers/services): cada módulo é autocontido, refletindo os contextos do negócio (vendas, caixa, estoque...).
- **Serialização explícita de `Decimal`** (`lib/serialize.ts`): evita perda de precisão ao converter valores monetários para JSON.
- **Sem autenticação (por ora)**: decisão consciente para uso local de loja única; é o principal ponto de evolução antes de qualquer deploy em rede.

### 5.7 Variáveis de ambiente

```env
DATABASE_URL="mysql://root:SENHA@localhost:3306/loja"   # URL-encode em caracteres especiais
PORT=3333
CORS_ORIGIN=http://localhost:5173
```

---

## 6. Como Rodar

```powershell
# Sobe a stack completa (MySQL check, Ollama, API IA, backend, frontend)
.\start-stack.ps1

# Para tudo
.\stop-stack.ps1
```

Manual:

```powershell
cd backend;  npm run dev    # API em http://localhost:3333
cd frontend; npm run dev    # SPA em http://localhost:5173
```

---

## 7. Limitações Conhecidas e Próximos Passos

- **Sem autenticação/autorização** — pré-requisito para multiusuário ou acesso em rede.
- **Sem testes automatizados** — a lógica transacional de `sales.service.ts` e `cash.service.ts` é a candidata prioritária.
- **Sem Docker Compose** — a stack depende de scripts PowerShell e serviços Windows locais.
- **Sem CI/CD** — deploy é manual/local.
