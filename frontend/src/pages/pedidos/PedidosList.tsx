import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { api } from '../../lib/api';
import { formatBRL, formatDateTime, paymentMethodLabels, saleStatusLabels } from '../../lib/format';
import { Sale } from '../../types';

export function PedidosList() {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [status, setStatus] = useState('');
  const navigate = useNavigate();

  const { data: sales = [], isLoading } = useQuery({
    queryKey: ['sales', from, to, status],
    queryFn: () =>
      api
        .get<Sale[]>('/sales', {
          params: { from: from || undefined, to: to || undefined, status: status || undefined },
        })
        .then((r) => r.data),
  });

  const totalPeriod = sales.filter((s) => s.status === 'CONCLUIDA').reduce((acc, s) => acc + s.total, 0);

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography variant="h5">Pedidos</Typography>
        <Typography variant="subtitle1" color="text.secondary">
          Total do período: <strong>{formatBRL(totalPeriod)}</strong>
        </Typography>
      </Box>

      <Stack direction="row" spacing={2} sx={{ mb: 2 }}>
        <TextField
          size="small"
          label="De"
          type="date"
          value={from}
          onChange={(e) => setFrom(e.target.value)}
          InputLabelProps={{ shrink: true }}
          sx={{ bgcolor: 'background.paper' }}
        />
        <TextField
          size="small"
          label="Até"
          type="date"
          value={to}
          onChange={(e) => setTo(e.target.value)}
          InputLabelProps={{ shrink: true }}
          sx={{ bgcolor: 'background.paper' }}
        />
        <TextField
          select
          size="small"
          label="Status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          sx={{ width: 180, bgcolor: 'background.paper' }}
        >
          <MenuItem value="">Todos</MenuItem>
          <MenuItem value="CONCLUIDA">Concluída</MenuItem>
          <MenuItem value="CANCELADA">Cancelada</MenuItem>
        </TextField>
      </Stack>

      <TableContainer component={Paper}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Pedido</TableCell>
              <TableCell>Data</TableCell>
              <TableCell>Cliente</TableCell>
              <TableCell align="center">Itens</TableCell>
              <TableCell>Pagamento</TableCell>
              <TableCell align="center">Status</TableCell>
              <TableCell align="right">Total</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {sales.map((s) => (
              <TableRow key={s.id} hover sx={{ cursor: 'pointer' }} onClick={() => navigate(`/pedidos/${s.id}`)}>
                <TableCell>#{s.id}</TableCell>
                <TableCell>{formatDateTime(s.createdAt)}</TableCell>
                <TableCell>{(s.customer as { name?: string })?.name ?? 'Consumidor final'}</TableCell>
                <TableCell align="center">{s._count?.items ?? 0}</TableCell>
                <TableCell>{paymentMethodLabels[s.paymentMethod]}</TableCell>
                <TableCell align="center">
                  <Chip
                    size="small"
                    label={saleStatusLabels[s.status]}
                    color={s.status === 'CONCLUIDA' ? 'success' : 'default'}
                  />
                </TableCell>
                <TableCell align="right">{formatBRL(s.total)}</TableCell>
              </TableRow>
            ))}
            {!isLoading && sales.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                  Nenhum pedido encontrado.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}
