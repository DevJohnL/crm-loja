import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemText from '@mui/material/ListItemText';
import AttachMoneyIcon from '@mui/icons-material/AttachMoney';
import ShoppingCartIcon from '@mui/icons-material/ShoppingCart';
import ReceiptIcon from '@mui/icons-material/Receipt';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { api } from '../../lib/api';
import { formatBRL, paymentMethodLabels } from '../../lib/format';

const PIE_COLORS = ['#1565c0', '#2e7d32', '#ed6c02', '#9c27b0'];

function isoDaysAgo(days: number) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
}

export function Dashboard() {
  const [days, setDays] = useState(30);
  const from = isoDaysAgo(days - 1);

  const { data: summary } = useQuery({
    queryKey: ['dashboard', 'summary', from],
    queryFn: () =>
      api
        .get<{ revenue: number; salesCount: number; averageTicket: number }>('/dashboard/summary', {
          params: { from },
        })
        .then((r) => r.data),
  });

  const { data: salesByPeriod = [] } = useQuery({
    queryKey: ['dashboard', 'sales-by-period', from],
    queryFn: () =>
      api
        .get<{ date: string; total: number }[]>('/dashboard/sales-by-period', { params: { from } })
        .then((r) => r.data),
  });

  const { data: topProducts = [] } = useQuery({
    queryKey: ['dashboard', 'top-products', from],
    queryFn: () =>
      api
        .get<{ name: string; quantity: number; total: number }[]>('/dashboard/top-products', {
          params: { from, limit: 5 },
        })
        .then((r) => r.data),
  });

  const { data: cashFlow = [] } = useQuery({
    queryKey: ['dashboard', 'cash-flow', from],
    queryFn: () =>
      api
        .get<{ paymentMethod: string; total: number; count: number }[]>('/dashboard/cash-flow', {
          params: { from },
        })
        .then((r) => r.data),
  });

  const { data: lowStock = [] } = useQuery({
    queryKey: ['dashboard', 'low-stock'],
    queryFn: () =>
      api
        .get<{ id: number; name: string; quantity: number; minStock: number }[]>('/dashboard/low-stock')
        .then((r) => r.data),
  });

  const chartData = salesByPeriod.map((d) => ({
    ...d,
    label: new Date(`${d.date}T12:00:00`).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }),
  }));

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography variant="h5">Dashboard</Typography>
        <TextField select size="small" value={days} onChange={(e) => setDays(Number(e.target.value))} sx={{ width: 180, bgcolor: 'background.paper' }}>
          <MenuItem value={7}>Últimos 7 dias</MenuItem>
          <MenuItem value={30}>Últimos 30 dias</MenuItem>
          <MenuItem value={90}>Últimos 90 dias</MenuItem>
        </TextField>
      </Box>

      {/* Cards de resumo */}
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ mb: 3 }}>
        <Paper sx={{ p: 2, flex: 1, display: 'flex', alignItems: 'center', gap: 2 }}>
          <AttachMoneyIcon color="success" fontSize="large" />
          <Box>
            <Typography variant="body2" color="text.secondary">
              Faturamento
            </Typography>
            <Typography variant="h5">{formatBRL(summary?.revenue)}</Typography>
          </Box>
        </Paper>
        <Paper sx={{ p: 2, flex: 1, display: 'flex', alignItems: 'center', gap: 2 }}>
          <ShoppingCartIcon color="primary" fontSize="large" />
          <Box>
            <Typography variant="body2" color="text.secondary">
              Vendas
            </Typography>
            <Typography variant="h5">{summary?.salesCount ?? 0}</Typography>
          </Box>
        </Paper>
        <Paper sx={{ p: 2, flex: 1, display: 'flex', alignItems: 'center', gap: 2 }}>
          <ReceiptIcon color="secondary" fontSize="large" />
          <Box>
            <Typography variant="body2" color="text.secondary">
              Ticket médio
            </Typography>
            <Typography variant="h5">{formatBRL(summary?.averageTicket)}</Typography>
          </Box>
        </Paper>
      </Stack>

      {/* Gráfico de vendas por dia */}
      <Paper sx={{ p: 2, mb: 3 }}>
        <Typography variant="h6" sx={{ mb: 2 }}>
          Vendas por dia
        </Typography>
        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="label" tick={{ fontSize: 12 }} />
            <YAxis tick={{ fontSize: 12 }} tickFormatter={(v: number) => `R$${v}`} />
            <Tooltip formatter={(value) => [formatBRL(Number(value)), 'Total']} />
            <Line type="monotone" dataKey="total" stroke="#1565c0" strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </Paper>

      <Stack direction={{ xs: 'column', lg: 'row' }} spacing={2} sx={{ mb: 3 }}>
        {/* Top produtos */}
        <Paper sx={{ p: 2, flex: 1 }}>
          <Typography variant="h6" sx={{ mb: 2 }}>
            Produtos mais vendidos
          </Typography>
          {topProducts.length > 0 ? (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={topProducts} layout="vertical" margin={{ left: 40 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" tick={{ fontSize: 12 }} />
                <YAxis type="category" dataKey="name" width={140} tick={{ fontSize: 12 }} />
                <Tooltip formatter={(value, name) => [value, name === 'quantity' ? 'Unidades' : name]} />
                <Bar dataKey="quantity" fill="#2e7d32" name="Unidades" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <Typography color="text.secondary" sx={{ py: 6, textAlign: 'center' }}>
              Sem vendas no período.
            </Typography>
          )}
        </Paper>

        {/* Por forma de pagamento */}
        <Paper sx={{ p: 2, flex: 1 }}>
          <Typography variant="h6" sx={{ mb: 2 }}>
            Por forma de pagamento
          </Typography>
          {cashFlow.length > 0 ? (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie
                  data={cashFlow.map((c) => ({ ...c, label: paymentMethodLabels[c.paymentMethod] }))}
                  dataKey="total"
                  nameKey="label"
                  cx="50%"
                  cy="50%"
                  outerRadius={90}
                  label={(entry) => formatBRL(entry.total as number)}
                >
                  {cashFlow.map((_c, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => formatBRL(Number(value))} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <Typography color="text.secondary" sx={{ py: 6, textAlign: 'center' }}>
              Sem vendas no período.
            </Typography>
          )}
        </Paper>
      </Stack>

      {/* Alerta de estoque baixo */}
      <Paper sx={{ p: 2 }}>
        <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1 }}>
          <WarningAmberIcon color="warning" />
          <Typography variant="h6">Estoque baixo</Typography>
          <Chip size="small" label={lowStock.length} color={lowStock.length > 0 ? 'warning' : 'default'} />
        </Stack>
        {lowStock.length > 0 ? (
          <List dense>
            {lowStock.map((p) => (
              <ListItem
                key={p.id}
                component={Link}
                to={`/produtos/${p.id}`}
                sx={{ color: 'inherit', '&:hover': { bgcolor: 'action.hover' } }}
              >
                <ListItemText
                  primary={p.name}
                  secondary={`Estoque: ${p.quantity} — mínimo: ${p.minStock}`}
                />
              </ListItem>
            ))}
          </List>
        ) : (
          <Typography color="text.secondary">Nenhum produto abaixo do estoque mínimo. ✔</Typography>
        )}
      </Paper>
    </Box>
  );
}
