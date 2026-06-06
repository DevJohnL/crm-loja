import { Routes, Route } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Dashboard } from './pages/dashboard/Dashboard';
import { ClientesList } from './pages/clientes/ClientesList';
import { ClienteForm } from './pages/clientes/ClienteForm';
import { ClienteDetalhe } from './pages/clientes/ClienteDetalhe';
import { ProdutosList } from './pages/produtos/ProdutosList';
import { ProdutoForm } from './pages/produtos/ProdutoForm';
import { CategoriasList } from './pages/categorias/CategoriasList';
import { FornecedoresList } from './pages/fornecedores/FornecedoresList';
import { MovimentacoesList } from './pages/estoque/MovimentacoesList';
import { PDV } from './pages/caixa/PDV';
import { CaixaSessao } from './pages/caixa/CaixaSessao';
import { PedidosList } from './pages/pedidos/PedidosList';
import { PedidoDetalhe } from './pages/pedidos/PedidoDetalhe';

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/clientes" element={<ClientesList />} />
        <Route path="/clientes/novo" element={<ClienteForm />} />
        <Route path="/clientes/:id/editar" element={<ClienteForm />} />
        <Route path="/clientes/:id" element={<ClienteDetalhe />} />
        <Route path="/produtos" element={<ProdutosList />} />
        <Route path="/produtos/novo" element={<ProdutoForm />} />
        <Route path="/produtos/:id" element={<ProdutoForm />} />
        <Route path="/categorias" element={<CategoriasList />} />
        <Route path="/fornecedores" element={<FornecedoresList />} />
        <Route path="/estoque/movimentacoes" element={<MovimentacoesList />} />
        <Route path="/caixa" element={<PDV />} />
        <Route path="/caixa/sessao" element={<CaixaSessao />} />
        <Route path="/pedidos" element={<PedidosList />} />
        <Route path="/pedidos/:id" element={<PedidoDetalhe />} />
      </Routes>
    </Layout>
  );
}
