import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Alert from '@mui/material/Alert';
import Autocomplete from '@mui/material/Autocomplete';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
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
import RemoveIcon from '@mui/icons-material/Remove';
import DeleteIcon from '@mui/icons-material/Delete';
import PointOfSaleIcon from '@mui/icons-material/PointOfSale';
import { api, getErrorMessage } from '../../lib/api';
import { formatBRL, paymentMethodLabels } from '../../lib/format';
import { CashSession, Customer, Product } from '../../types';
import { useSnackbar } from '../../components/SnackbarProvider';

interface CartItem {
  product: Product;
  quantity: number;
}

export function PDV() {
  const [productQuery, setProductQuery] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [paymentMethod, setPaymentMethod] = useState('DINHEIRO');
  const [discount, setDiscount] = useState('');
  const queryClient = useQueryClient();
  const { showMessage } = useSnackbar();

  const { data: session, isLoading: sessionLoading } = useQuery({
    queryKey: ['cash', 'current'],
    queryFn: () => api.get<CashSession | null>('/cash/current').then((r) => r.data),
  });

  const { data: searchResults = [] } = useQuery({
    queryKey: ['products', 'search', productQuery],
    queryFn: () => api.get<Product[]>('/products/search', { params: { q: productQuery } }).then((r) => r.data),
    enabled: productQuery.length >= 1,
  });

  const { data: customers = [] } = useQuery({
    queryKey: ['customers', ''],
    queryFn: () => api.get<Customer[]>('/customers').then((r) => r.data),
  });

  const subtotal = useMemo(
    () => cart.reduce((acc, item) => acc + item.product.salePrice * item.quantity, 0),
    [cart]
  );
  const discountValue = Number(discount) || 0;
  const total = Math.max(subtotal - discountValue, 0);

  const addToCart = (product: Product | null) => {
    if (!product) return;
    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        if (existing.quantity >= product.quantity) {
          showMessage(`Estoque máximo de "${product.name}": ${product.quantity}`, 'warning');
          return prev;
        }
        return prev.map((i) => (i.product.id === product.id ? { ...i, quantity: i.quantity + 1 } : i));
      }
      if (product.quantity < 1) {
        showMessage(`"${product.name}" sem estoque.`, 'warning');
        return prev;
      }
      return [...prev, { product, quantity: 1 }];
    });
    setProductQuery('');
  };

  const changeQuantity = (productId: number, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) => {
          if (i.product.id !== productId) return i;
          const next = i.quantity + delta;
          if (next > i.product.quantity) {
            showMessage(`Estoque máximo: ${i.product.quantity}`, 'warning');
            return i;
          }
          return { ...i, quantity: next };
        })
        .filter((i) => i.quantity > 0)
    );
  };

  const checkoutMutation = useMutation({
    mutationFn: () =>
      api.post('/sales', {
        customerId: customer?.id ?? null,
        paymentMethod,
        discount: discountValue,
        items: cart.map((i) => ({ productId: i.product.id, quantity: i.quantity })),
      }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['sales'] });
      queryClient.invalidateQueries({ queryKey: ['cash'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      showMessage(`Venda #${res.data.id} finalizada — ${formatBRL(res.data.total)}`);
      setCart([]);
      setCustomer(null);
      setDiscount('');
      setPaymentMethod('DINHEIRO');
    },
    onError: (err) => showMessage(getErrorMessage(err), 'error'),
  });

  if (!sessionLoading && !session) {
    return (
      <Box sx={{ maxWidth: 600 }}>
        <Typography variant="h5" sx={{ mb: 2 }}>
          PDV — Ponto de Venda
        </Typography>
        <Alert
          severity="warning"
          action={
            <Button color="inherit" size="small" component={Link} to="/caixa/sessao">
              Abrir Caixa
            </Button>
          }
        >
          Nenhum caixa aberto. Abra o caixa para começar a vender.
        </Alert>
      </Box>
    );
  }

  return (
    <Box>
      <Typography variant="h5" sx={{ mb: 2 }}>
        PDV — Ponto de Venda
      </Typography>

      <Stack direction={{ xs: 'column', lg: 'row' }} spacing={2}>
        {/* Carrinho */}
        <Box sx={{ flex: 2 }}>
          <Paper sx={{ p: 2, mb: 2 }}>
            <Autocomplete
              options={searchResults}
              getOptionLabel={(p) => `${p.name}${p.sku ? ` (${p.sku})` : ''} — ${formatBRL(p.salePrice)}`}
              filterOptions={(x) => x}
              inputValue={productQuery}
              onInputChange={(_e, v) => setProductQuery(v)}
              value={null}
              onChange={(_e, v) => addToCart(v)}
              noOptionsText="Digite para buscar produtos..."
              blurOnSelect
              renderInput={(params) => (
                <TextField
                  {...params}
                  autoFocus
                  label="Buscar produto (nome, SKU ou código de barras)"
                  placeholder="Ex: Coca-Cola"
                />
              )}
            />
          </Paper>

          <TableContainer component={Paper}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Produto</TableCell>
                  <TableCell align="center" sx={{ width: 160 }}>
                    Qtde
                  </TableCell>
                  <TableCell align="right">Unitário</TableCell>
                  <TableCell align="right">Total</TableCell>
                  <TableCell align="right" sx={{ width: 60 }} />
                </TableRow>
              </TableHead>
              <TableBody>
                {cart.map((item) => (
                  <TableRow key={item.product.id}>
                    <TableCell>{item.product.name}</TableCell>
                    <TableCell align="center">
                      <IconButton size="small" onClick={() => changeQuantity(item.product.id, -1)}>
                        <RemoveIcon fontSize="small" />
                      </IconButton>
                      <Typography component="span" sx={{ mx: 1, minWidth: 24, display: 'inline-block' }}>
                        {item.quantity}
                      </Typography>
                      <IconButton size="small" onClick={() => changeQuantity(item.product.id, 1)}>
                        <AddIcon fontSize="small" />
                      </IconButton>
                    </TableCell>
                    <TableCell align="right">{formatBRL(item.product.salePrice)}</TableCell>
                    <TableCell align="right">{formatBRL(item.product.salePrice * item.quantity)}</TableCell>
                    <TableCell align="right">
                      <IconButton
                        size="small"
                        color="error"
                        onClick={() => setCart((prev) => prev.filter((i) => i.product.id !== item.product.id))}
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))}
                {cart.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} align="center" sx={{ py: 6, color: 'text.secondary' }}>
                      Carrinho vazio. Busque um produto acima para começar.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </Box>

        {/* Resumo / finalização */}
        <Paper sx={{ p: 2, flex: 1, alignSelf: 'flex-start', minWidth: 300 }}>
          <Typography variant="h6" sx={{ mb: 2 }}>
            Finalizar Venda
          </Typography>
          <Stack spacing={2}>
            <Autocomplete
              options={customers}
              getOptionLabel={(c) => c.name}
              value={customer}
              onChange={(_e, v) => setCustomer(v)}
              renderInput={(params) => <TextField {...params} label="Cliente (opcional)" size="small" />}
            />
            <TextField
              select
              label="Forma de pagamento"
              size="small"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
            >
              {Object.entries(paymentMethodLabels).map(([value, label]) => (
                <MenuItem key={value} value={value}>
                  {label}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              label="Desconto"
              size="small"
              type="number"
              value={discount}
              onChange={(e) => setDiscount(e.target.value)}
              InputProps={{ startAdornment: <InputAdornment position="start">R$</InputAdornment> }}
              inputProps={{ step: '0.01', min: 0, max: subtotal }}
            />

            <Box sx={{ borderTop: 1, borderColor: 'divider', pt: 2 }}>
              <Stack direction="row" justifyContent="space-between">
                <Typography color="text.secondary">Subtotal</Typography>
                <Typography>{formatBRL(subtotal)}</Typography>
              </Stack>
              <Stack direction="row" justifyContent="space-between">
                <Typography color="text.secondary">Desconto</Typography>
                <Typography color="error">− {formatBRL(discountValue)}</Typography>
              </Stack>
              <Stack direction="row" justifyContent="space-between" sx={{ mt: 1 }}>
                <Typography variant="h6">Total</Typography>
                <Typography variant="h6" color="primary">
                  {formatBRL(total)}
                </Typography>
              </Stack>
            </Box>

            <Button
              variant="contained"
              size="large"
              color="secondary"
              startIcon={<PointOfSaleIcon />}
              disabled={cart.length === 0 || checkoutMutation.isPending || discountValue > subtotal}
              onClick={() => checkoutMutation.mutate()}
            >
              Finalizar Venda
            </Button>
          </Stack>
        </Paper>
      </Stack>
    </Box>
  );
}
