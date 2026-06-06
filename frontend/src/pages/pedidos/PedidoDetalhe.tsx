import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import CancelIcon from '@mui/icons-material/Cancel';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { api, getErrorMessage } from '../../lib/api';
import { formatBRL, formatDateTime, paymentMethodLabels, saleStatusLabels } from '../../lib/format';
import { Sale } from '../../types';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { useSnackbar } from '../../components/SnackbarProvider';

export function PedidoDetalhe() {
  const { id } = useParams();
  const [confirmCancel, setConfirmCancel] = useState(false);
  const queryClient = useQueryClient();
  const { showMessage } = useSnackbar();

  const { data: sale } = useQuery({
    queryKey: ['sales', 'detail', id],
    queryFn: () => api.get<Sale>(`/sales/${id}`).then((r) => r.data),
  });

  const cancelMutation = useMutation({
    mutationFn: () => api.post(`/sales/${id}/cancel`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['cash'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      showMessage('Venda cancelada — estoque e caixa estornados.');
      setConfirmCancel(false);
    },
    onError: (err) => {
      showMessage(getErrorMessage(err), 'error');
      setConfirmCancel(false);
    },
  });

  if (!sale) return null;

  const customerName = (sale.customer as { name?: string })?.name ?? 'Consumidor final';

  return (
    <Box sx={{ maxWidth: 800 }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
        <Stack direction="row" spacing={2} alignItems="center">
          <Button startIcon={<ArrowBackIcon />} component={Link} to="/pedidos">
            Voltar
          </Button>
          <Typography variant="h5">Pedido #{sale.id}</Typography>
          <Chip
            label={saleStatusLabels[sale.status]}
            color={sale.status === 'CONCLUIDA' ? 'success' : 'default'}
          />
        </Stack>
        {sale.status === 'CONCLUIDA' && (
          <Button variant="outlined" color="error" startIcon={<CancelIcon />} onClick={() => setConfirmCancel(true)}>
            Cancelar Venda
          </Button>
        )}
      </Stack>

      <Paper sx={{ p: 2, mb: 2 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={4}>
          <Box>
            <Typography variant="body2" color="text.secondary">
              Data
            </Typography>
            <Typography>{formatDateTime(sale.createdAt)}</Typography>
          </Box>
          <Box>
            <Typography variant="body2" color="text.secondary">
              Cliente
            </Typography>
            <Typography>{customerName}</Typography>
          </Box>
          <Box>
            <Typography variant="body2" color="text.secondary">
              Pagamento
            </Typography>
            <Typography>{paymentMethodLabels[sale.paymentMethod]}</Typography>
          </Box>
        </Stack>
      </Paper>

      <TableContainer component={Paper} sx={{ mb: 2 }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Produto</TableCell>
              <TableCell align="center">Qtde</TableCell>
              <TableCell align="right">Unitário</TableCell>
              <TableCell align="right">Total</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {sale.items?.map((item) => (
              <TableRow key={item.id}>
                <TableCell>{item.product?.name}</TableCell>
                <TableCell align="center">{item.quantity}</TableCell>
                <TableCell align="right">{formatBRL(item.unitPrice)}</TableCell>
                <TableCell align="right">{formatBRL(item.total)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <Paper sx={{ p: 2, maxWidth: 320, ml: 'auto' }}>
        <Stack direction="row" justifyContent="space-between">
          <Typography color="text.secondary">Subtotal</Typography>
          <Typography>{formatBRL(sale.subtotal)}</Typography>
        </Stack>
        <Stack direction="row" justifyContent="space-between">
          <Typography color="text.secondary">Desconto</Typography>
          <Typography color="error">− {formatBRL(sale.discount)}</Typography>
        </Stack>
        <Stack direction="row" justifyContent="space-between" sx={{ mt: 1 }}>
          <Typography variant="h6">Total</Typography>
          <Typography variant="h6" color="primary">
            {formatBRL(sale.total)}
          </Typography>
        </Stack>
      </Paper>

      <ConfirmDialog
        open={confirmCancel}
        title="Cancelar venda"
        message={`Cancelar o pedido #${sale.id}? O estoque será estornado e, se a venda foi em dinheiro, o valor será retirado do caixa.`}
        confirmLabel="Cancelar Venda"
        onConfirm={() => cancelMutation.mutate()}
        onClose={() => setConfirmCancel(false)}
      />
    </Box>
  );
}
