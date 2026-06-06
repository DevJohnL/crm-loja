import { FormEvent, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import InputAdornment from '@mui/material/InputAdornment';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import Alert from '@mui/material/Alert';
import { api, getErrorMessage } from '../../lib/api';
import { Category, Product } from '../../types';
import { useSnackbar } from '../../components/SnackbarProvider';

const empty = {
  name: '',
  sku: '',
  barcode: '',
  categoryId: '',
  costPrice: '',
  salePrice: '',
  quantity: '0',
  minStock: '0',
};

export function ProdutoForm() {
  const { id } = useParams();
  const isEdit = !!id;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showMessage } = useSnackbar();
  const [form, setForm] = useState(empty);

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: () => api.get<Category[]>('/categories').then((r) => r.data),
  });

  const { data: product } = useQuery({
    queryKey: ['products', 'detail', id],
    queryFn: () => api.get<Product>(`/products/${id}`).then((r) => r.data),
    enabled: isEdit,
  });

  useEffect(() => {
    if (product) {
      setForm({
        name: product.name,
        sku: product.sku ?? '',
        barcode: product.barcode ?? '',
        categoryId: product.categoryId ? String(product.categoryId) : '',
        costPrice: String(product.costPrice),
        salePrice: String(product.salePrice),
        quantity: String(product.quantity),
        minStock: String(product.minStock),
      });
    }
  }, [product]);

  const saveMutation = useMutation({
    mutationFn: (data: typeof empty) => {
      const payload = {
        name: data.name,
        sku: data.sku || null,
        barcode: data.barcode || null,
        categoryId: data.categoryId ? Number(data.categoryId) : null,
        costPrice: Number(data.costPrice || 0),
        salePrice: Number(data.salePrice),
        quantity: Number(data.quantity || 0),
        minStock: Number(data.minStock || 0),
      };
      return isEdit ? api.put(`/products/${id}`, payload) : api.post('/products', payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      showMessage(isEdit ? 'Produto atualizado.' : 'Produto cadastrado.');
      navigate('/produtos');
    },
    onError: (err) => showMessage(getErrorMessage(err), 'error'),
  });

  const set = (field: keyof typeof empty) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [field]: e.target.value }));

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    saveMutation.mutate(form);
  };

  return (
    <Box component="form" onSubmit={handleSubmit} sx={{ maxWidth: 720 }}>
      <Typography variant="h5" sx={{ mb: 2 }}>
        {isEdit ? 'Editar Produto' : 'Novo Produto'}
      </Typography>

      <Paper sx={{ p: 3 }}>
        <Stack spacing={2}>
          <TextField label="Nome *" value={form.name} onChange={set('name')} fullWidth required />
          <Stack direction="row" spacing={2}>
            <TextField label="SKU" value={form.sku} onChange={set('sku')} fullWidth />
            <TextField label="Código de barras" value={form.barcode} onChange={set('barcode')} fullWidth />
            <TextField select label="Categoria" value={form.categoryId} onChange={set('categoryId')} fullWidth>
              <MenuItem value="">Sem categoria</MenuItem>
              {categories.map((c) => (
                <MenuItem key={c.id} value={String(c.id)}>
                  {c.name}
                </MenuItem>
              ))}
            </TextField>
          </Stack>
          <Stack direction="row" spacing={2}>
            <TextField
              label="Preço de custo"
              type="number"
              value={form.costPrice}
              onChange={set('costPrice')}
              fullWidth
              InputProps={{ startAdornment: <InputAdornment position="start">R$</InputAdornment> }}
              inputProps={{ step: '0.01', min: 0 }}
            />
            <TextField
              label="Preço de venda *"
              type="number"
              value={form.salePrice}
              onChange={set('salePrice')}
              fullWidth
              required
              InputProps={{ startAdornment: <InputAdornment position="start">R$</InputAdornment> }}
              inputProps={{ step: '0.01', min: 0.01 }}
            />
          </Stack>
          <Stack direction="row" spacing={2}>
            <TextField
              label="Quantidade inicial"
              type="number"
              value={form.quantity}
              onChange={set('quantity')}
              fullWidth
              disabled={isEdit}
              helperText={isEdit ? 'Use Estoque > Movimentações para ajustar o saldo' : undefined}
              inputProps={{ min: 0 }}
            />
            <TextField
              label="Estoque mínimo"
              type="number"
              value={form.minStock}
              onChange={set('minStock')}
              fullWidth
              inputProps={{ min: 0 }}
            />
          </Stack>

          {isEdit && product && product.quantity <= product.minStock && (
            <Alert severity="warning">
              Estoque atual ({product.quantity}) está no nível mínimo ou abaixo ({product.minStock}).
            </Alert>
          )}

          <Stack direction="row" spacing={2} justifyContent="flex-end">
            <Button onClick={() => navigate('/produtos')}>Cancelar</Button>
            <Button type="submit" variant="contained" disabled={saveMutation.isPending}>
              Salvar
            </Button>
          </Stack>
        </Stack>
      </Paper>
    </Box>
  );
}
