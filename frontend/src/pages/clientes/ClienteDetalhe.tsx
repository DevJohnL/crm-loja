import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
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
import EditIcon from '@mui/icons-material/Edit';
import { api } from '../../lib/api';
import { formatBRL, formatDateTime, formatDocument, paymentMethodLabels, saleStatusLabels } from '../../lib/format';
import { Customer, Sale } from '../../types';

export function ClienteDetalhe() {
  const { id } = useParams();

  const { data: customer } = useQuery({
    queryKey: ['customers', 'detail', id],
    queryFn: () => api.get<Customer>(`/customers/${id}`).then((r) => r.data),
  });

  const { data: sales = [] } = useQuery({
    queryKey: ['customers', 'sales', id],
    queryFn: () => api.get<Sale[]>(`/customers/${id}/sales`).then((r) => r.data),
  });

  if (!customer) return null;

  const totalSpent = sales.filter((s) => s.status === 'CONCLUIDA').reduce((acc, s) => acc + s.total, 0);

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography variant="h5">{customer.name}</Typography>
        <Button variant="outlined" startIcon={<EditIcon />} component={Link} to={`/clientes/${id}/editar`}>
          Editar
        </Button>
      </Box>

      <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ mb: 3 }}>
        <Paper sx={{ p: 2, flex: 1 }}>
          <Typography variant="subtitle2" color="text.secondary" gutterBottom>
            Dados
          </Typography>
          <Typography variant="body2">
            {customer.personType === 'FISICA' ? 'CPF' : 'CNPJ'}: {formatDocument(customer.document)}
          </Typography>
          <Typography variant="body2">Telefone: {customer.phone ?? '—'}</Typography>
          <Typography variant="body2">E-mail: {customer.email ?? '—'}</Typography>
          <Typography variant="body2">
            Endereço:{' '}
            {customer.street
              ? `${customer.street}, ${customer.number ?? 's/n'} — ${customer.district ?? ''} ${customer.city ?? ''}/${customer.state ?? ''}`
              : '—'}
          </Typography>
          {customer.notes && (
            <Typography variant="body2" sx={{ mt: 1, fontStyle: 'italic' }}>
              {customer.notes}
            </Typography>
          )}
        </Paper>
        <Paper sx={{ p: 2, minWidth: 220 }}>
          <Typography variant="subtitle2" color="text.secondary" gutterBottom>
            Resumo de compras
          </Typography>
          <Typography variant="h6">{formatBRL(totalSpent)}</Typography>
          <Typography variant="body2" color="text.secondary">
            {sales.length} pedido(s)
          </Typography>
        </Paper>
      </Stack>

      <Typography variant="h6" sx={{ mb: 1 }}>
        Histórico de compras
      </Typography>
      <TableContainer component={Paper}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Pedido</TableCell>
              <TableCell>Data</TableCell>
              <TableCell>Itens</TableCell>
              <TableCell>Pagamento</TableCell>
              <TableCell>Status</TableCell>
              <TableCell align="right">Total</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {sales.map((s) => (
              <TableRow key={s.id} hover component={Link} to={`/pedidos/${s.id}`} sx={{ textDecoration: 'none', cursor: 'pointer' }}>
                <TableCell>#{s.id}</TableCell>
                <TableCell>{formatDateTime(s.createdAt)}</TableCell>
                <TableCell>{s.items?.map((i) => `${i.quantity}x ${i.product?.name}`).join(', ')}</TableCell>
                <TableCell>{paymentMethodLabels[s.paymentMethod]}</TableCell>
                <TableCell>
                  <Chip
                    size="small"
                    label={saleStatusLabels[s.status]}
                    color={s.status === 'CONCLUIDA' ? 'success' : 'default'}
                  />
                </TableCell>
                <TableCell align="right">{formatBRL(s.total)}</TableCell>
              </TableRow>
            ))}
            {sales.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                  Nenhuma compra registrada.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}
