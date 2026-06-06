<div align="center">

# 🏪 CRM Loja — Sistema de Gestão para Varejo

**ERP web completo para loja física: PDV, caixa, estoque, clientes, fornecedores e dashboard analítico.**

![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white&labelColor=20232a)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)
![MUI](https://img.shields.io/badge/MUI-6-007FFF?logo=mui&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-6-2D3748?logo=prisma&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-8-4479A1?logo=mysql&logoColor=white)
![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)

</div>

---

## 📋 Sobre o Projeto

Lojas de pequeno e médio porte costumam operar com processos fragmentados: vendas anotadas sem vínculo com estoque, caixa sem reconciliação e nenhuma visão de faturamento. Este projeto resolve isso com um **ERP integrado**, onde uma única venda no PDV atualiza — de forma **atômica e transacional** — o registro da venda, a baixa de estoque e o movimento de caixa.

### ✨ Funcionalidades

| Módulo | O que faz |
|---|---|
| 🛒 **PDV (Ponto de Venda)** | Busca rápida de produtos, carrinho, desconto, 4 formas de pagamento (Dinheiro, Débito, Crédito, PIX) e cliente opcional |
| 💰 **Caixa** | Abertura com troco inicial, sangria, suprimento e fechamento com conferência (esperado × contado) |
| 📦 **Estoque** | Entradas com fornecedor e custo, saídas, ajustes/perdas, alerta de estoque mínimo e histórico completo |
| 📑 **Pedidos** | Histórico de vendas com detalhe e **cancelamento** (estorna estoque e caixa automaticamente) |
| 👥 **Clientes** | Cadastro PF (CPF) e PJ (CNPJ) com endereço, contato e observações |
| 🏷️ **Produtos & Categorias** | Catálogo com SKU, código de barras, preço de custo/venda e soft delete |
| 🚚 **Fornecedores** | Cadastro com CNPJ, vinculado às entradas de estoque |
| 📊 **Dashboard** | Faturamento do dia/mês, gráfico de vendas, top produtos, distribuição de pagamentos e estoque crítico |

---

## 🏗️ Arquitetura

```
┌─────────────────────┐        ┌─────────────────────┐        ┌──────────────┐
│  Frontend (SPA)     │  HTTP  │  Backend (REST API) │ Prisma │   MySQL 8    │
│  React + Vite + MUI │ ─────► │  Express + TS + Zod │ ─────► │  database:   │
│  :5173              │  JSON  │  :3333              │        │  loja        │
└─────────────────────┘        └─────────────────────┘        └──────────────┘
```

Monorepo com **npm workspaces**:

```
CRM/
├── backend/                  # API REST (Node.js + Express + Prisma)
│   ├── prisma/               # schema.prisma, migrations e seed
│   └── src/
│       ├── modules/          # Um módulo por domínio (routes → schema → service)
│       │   ├── customers/    ├── products/      ├── categories/
│       │   ├── suppliers/    ├── stock/         ├── cash/
│       │   ├── sales/        └── dashboard/
│       ├── middlewares/      # errorHandler global
│       └── lib/              # httpError, serialização de Decimal
└── frontend/                 # SPA (React + Vite + MUI)
    └── src/
        ├── pages/            # Uma pasta por tela: caixa, clientes, produtos...
        ├── components/       # Layout, dialogs, snackbar
        └── lib/              # Cliente Axios e formatação (BRL)
```

### 🧰 Stack

| Camada | Tecnologias |
|---|---|
| **Frontend** | React 18 · Vite 6 · TypeScript · Material-UI 6 · TanStack Query 5 · React Router 6 · Axios · Recharts |
| **Backend** | Node.js · Express 5 · TypeScript · Prisma ORM 6 · Zod · MySQL 8 |

**Por que essas escolhas?**

- **TanStack Query** em vez de Redux: o estado da aplicação é quase todo *server state* — cache, invalidação e refetch automáticos sem boilerplate.
- **Prisma**: schema declarativo como fonte da verdade, migrations versionadas e `$transaction` para garantir a atomicidade da venda.
- **Zod** na borda da API: nenhum payload chega à regra de negócio sem validação, com tipos inferidos do próprio schema.
- **`Decimal(10,2)`** para dinheiro: aritmética monetária segura, nunca `float`.

---

## 🚀 Como Rodar

### Pré-requisitos

- **Node.js** 18+
- **MySQL 8** rodando localmente (porta 3306)

### 1️⃣ Configurar o banco

Crie o arquivo `backend/.env` (use o `backend/.env.example` como base):

```env
DATABASE_URL="mysql://root:SUA_SENHA@localhost:3306/loja"
PORT=3333
CORS_ORIGIN=http://localhost:5173
```

> 💡 Se a senha tiver caracteres especiais (`@`, `#`, `%`...), use URL-encoding (ex.: `@` → `%40`).
> O database `loja` é criado automaticamente pelo `prisma migrate dev`.

### 2️⃣ Instalar e preparar (primeira vez)

```powershell
npm install
npm --workspace backend run prisma:migrate   # cria as tabelas
npx --workspace backend prisma db seed       # dados de exemplo
```

### 3️⃣ Subir os servidores

```powershell
npm run dev
```

| Serviço | URL |
|---|---|
| 🖥️ Frontend | http://localhost:5173 |
| ⚙️ Backend | http://localhost:3333/api |
| ❤️ Health check | http://localhost:3333/api/health |

---

## 🔄 Fluxo de Uso

1. **Caixa → Abrir Caixa** com o valor de troco inicial
2. **PDV**: busque produtos, monte o carrinho, escolha o cliente (opcional) e finalize
   - Venda em **dinheiro** entra no saldo físico do caixa; cartão/PIX não
   - O estoque baixa automaticamente
3. **Pedidos**: histórico de vendas; é possível **cancelar** (estorna estoque e caixa)
4. **Estoque → Movimentações**: entrada de mercadoria (com fornecedor e custo) e ajustes/perdas
5. **Caixa**: sangria (retirada) e suprimento (reforço); o **fechamento** compara o valor contado com o esperado
6. **Dashboard**: faturamento, vendas por dia, top produtos, formas de pagamento e alerta de estoque baixo

---

## 📐 Regras de Negócio

- ✅ Venda só é permitida com **caixa aberto**
- ⚛️ Criação de venda é **transacional**: `Sale` + itens + baixa de estoque + movimento de caixa — tudo ou nada
- 📸 `SaleItem.unitPrice` é um **snapshot** do preço no momento da venda (alterar o produto não reescreve o histórico)
- 💵 Somente **dinheiro** impacta o saldo físico do caixa; cartão/PIX são registrados mas não entram na gaveta
- 🔢 Valores monetários usam `Decimal(10,2)` no banco; aritmética monetária só no backend
- 🗃️ Produto com vendas registradas é **inativado** (soft delete), nunca apagado

---

## 🗄️ Modelo de Dados

| Entidade | Descrição |
|---|---|
| `Customer` | Cliente PF/PJ, documento, endereço e contato |
| `Product` | SKU, barcode, preços de custo/venda, estoque atual e mínimo |
| `Category` / `Supplier` | Categorias de produto e fornecedores (CNPJ) |
| `Sale` / `SaleItem` | Cabeçalho da venda e itens com snapshot de preço |
| `StockMovement` | Entrada / saída / ajuste com custo unitário |
| `CashSession` / `CashMovement` | Sessões de caixa e movimentos (ABERTURA, VENDA, ESTORNO, SANGRIA, SUPRIMENTO, FECHAMENTO) |

📄 Schema completo: [`backend/prisma/schema.prisma`](backend/prisma/schema.prisma)

---

## 🛠️ Comandos Úteis

```powershell
npm run dev:back                              # só o backend
npm run dev:front                             # só o frontend
npx --workspace backend prisma studio         # GUI do banco
npx --workspace backend prisma migrate dev    # nova migration após alterar o schema
```

---

## 📚 Documentação

- [📖 Documentação Técnica (Frontend & Backend)](DOCUMENTACAO_TECNICA.md)
- [📊 Data Engineering & IA](DOCUMENTACAO_DATA_ENGINEERING.md) *(camada analítica — não incluída neste repositório)*

---

## 📄 Licença

Distribuído sob a licença **MIT**. Veja [`LICENSE`](LICENSE) para mais informações.

---

<div align="center">
Feito com ❤️ por <a href="https://github.com/DevJohnL">João Nascimento</a>
</div>
