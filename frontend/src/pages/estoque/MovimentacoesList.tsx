import { FormEvent, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Autocomplete from '@mui/material/Autocomplete';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import FormControlLabel from '@mui/material/FormControlLabel';
import Checkbox from '@mui/material/Checkbox';
import InputAdornment from '@mui/material/InputAdornment';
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
import AddIcon from '@mui/icons-material/Add';
import { api, getErrorMessage } from '../../lib/api';
import { formatBRL, formatDateTime } from '../../lib/format';
import { Product, StockMovement, Supplier } from '../../types';
import { useSnackbar } from '../../components/SnackbarProvider';

export function MovimentacoesList() {
  const [typeFilter, setTypeFilter] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const queryClient = useQueryClient();
  const { showMessage } = useSnackbar();

  // formulário da nova movimentação
  const [product, setProduct] = useState<Product | null>(null);
  const [type, setType] = useState<'ENTRADA' | 'SAIDA'>('ENTRADA');
  const [quantity, setQuantity] = useState('');
  const [unitCost, setUnitCost] = useState('');
  const [supplierId, setSupplierId] = useState('');
  const [reason, setReason] = useState('');
  const [updateCostPrice, setUpdateCostPrice] = useState(false);

  const { data: movements = [] } = useQuery({
    queryKey: ['stock-movements', typeFilter],
    queryFn: () =>
      api
        .get<StockMovement[]>('/stock/movements', { params: { type: typeFilter || undefined } })
        .then((r) => r.data),
  });

  const { data: products = [] } = useQuery({
    queryKey: ['products', 'all'],
    queryFn: () => api.get<Product[]>('/products').then((r) => r.data),
  });

  const { data: suppliers = [] } = useQuery({
    queryKey: ['suppliers'],
    queryFn: () => api.get<Supplier[]>('/suppliers').then((r) => r.data),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      api.post('/stock/movements', {
        productId: product!.id,
        type,
        quantity: Number(quantity),
        unitCost: unitCost ? Number(unitCost) : null,
        supplierId: supplierId ? Number(supplierId) : null,
        reason: reason || null,
        updateCostPrice,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['stock-movements'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      showMessage('Movimentação registrada.');
      setDialogOpen(false);
      setProduct(null);
      setQuantity('');
      setUnitCost('');
      setSupplierId('');
      setReason('');
      setUpdateCostPrice(false);
    },
    onError: (err) => showMessage(getErrorMessage(err), 'error'),
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (product && Number(quantity) > 0) createMutation.mutate();
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography variant="h5">Movimentações de Estoque</Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => setDialogOpen(true)}>
          Nova Movimentação
        </Button>
      </Box>

      <TextField
        select
        size="small"
        label="Tipo"
        value={typeFilter}
        onChange={(e) => setTypeFilter(e.target.value)}
        sx={{ mb: 2, width: 200, bgcolor: 'background.paper' }}
      >
        <MenuItem value="">Todos</MenuItem>
        <MenuItem value="ENTRADA">Entrada</MenuItem>
        <MenuItem value="SAIDA">Saída</MenuItem>
      </TextField>

      <TableContainer component={Paper}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Data</TableCell>
              <TableCell>Produto</TableCell>
              <TableCell align="center">Tipo</TableCell>
              <TableCell align="center">Qtde</TableCell>
              <TableCell align="right">Custo Unit.</TableCell>
              <TableCell>Fornecedor</TableCell>
              <TableCell>Motivo</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {movements.map((m) => (
              <TableRow key={m.id} hover>
                <TableCell>{formatDateTime(m.createdAt)}</TableCell>
                <TableCell>{m.product?.name}</TableCell>
                <TableCell align="center">
                  <Chip
                    size="small"
                    label={m.type === 'ENTRADA' ? 'Entrada' : 'Saída'}
                    color={m.type === 'ENTRADA' ? 'success' : 'error'}
                    variant="outlined"
                  />
                </TableCell>
                <TableCell align="center">{m.quantity}</TableCell>
                <TableCell align="right">{m.unitCost != null ? formatBRL(m.unitCost) : '—'}</TableCell>
                <TableCell>{m.supplier?.name ?? '—'}</TableCell>
                <TableCell>{m.reason ?? '—'}</TableCell>
              </TableRow>
            ))}
            {movements.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                  Nenhuma movimentação registrada.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} fullWidth maxWidth="sm">
        <form onSubmit={handleSubmit}>
          <DialogTitle>Nova Movimentação</DialogTitle>
          <DialogContent>
            <Stack spacing={2} sx={{ mt: 1 }}>
              <Autocomplete
                options={products}
                getOptionLabel={(p) => `${p.name}${p.sku ? ` (${p.sku})` : ''} — estoque: ${p.quantity}`}
                value={product}
                onChange={(_e, v) => setProduct(v)}
                renderInput={(params) => <TextField {...params} label="Produto *" required />}
              />
              <Stack direction="row" spacing={2}>
                <TextField
                  select
                  label="Tipo"
                  value={type}
                  onChange={(e) => setType(e.target.value as 'ENTRADA' | 'SAIDA')}
                  fullWidth
                >
                  <MenuItem value="ENTRADA">Entrada</MenuItem>
                  <MenuItem value="SAIDA">Saída</MenuItem>
                </TextField>
                <TextField
                  label="Quantidade *"
                  type="number"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  fullWidth
                  required
                  inputProps={{ min: 1 }}
                />
              </Stack>
              {type === 'ENTRADA' && (
                <>
                  <Stack direction="row" spacing={2}>
                    <TextField
                      label="Custo unitário"
                      type="number"
                      value={unitCost}
                      onChange={(e) => setUnitCost(e.target.value)}
                      fullWidth
                      InputProps={{ startAdornment: <InputAdornment position="start">R$</InputAdornment> }}
                      inputProps={{ step: '0.01', min: 0 }}
                    />
                    <TextField
                      select
                      label="Fornecedor"
                      value={supplierId}
                      onChange={(e) => setSupplierId(e.target.value)}
                      fullWidth
                    >
                      <MenuItem value="">Sem fornecedor</MenuItem>
                      {suppliers.map((s) => (
                        <MenuItem key={s.id} value={String(s.id)}>
                          {s.name}
                        </MenuItem>
                      ))}
                    </TextField>
                  </Stack>
                  <FormControlLabel
                    control={
                      <Checkbox checked={updateCostPrice} onChange={(e) => setUpdateCostPrice(e.target.checked)} />
                    }
                    label="Atualizar preço de custo do produto com este valor"
                  />
                </>
              )}
              <TextField
                label="Motivo / Observação"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                fullWidth
                placeholder={type === 'SAIDA' ? 'Ex: perda, avaria, ajuste de inventário' : 'Ex: compra, reposição'}
              />
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setDialogOpen(false)}>Cancelar</Button>
            <Button type="submit" variant="contained" disabled={!product || !quantity || createMutation.isPending}>
              Registrar
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </Box>
  );
}
