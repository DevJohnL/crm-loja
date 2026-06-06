import { FormEvent, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { api, getErrorMessage } from '../../lib/api';
import { Customer } from '../../types';
import { useSnackbar } from '../../components/SnackbarProvider';

const empty = {
  name: '',
  personType: 'FISICA',
  document: '',
  phone: '',
  email: '',
  zipCode: '',
  street: '',
  number: '',
  complement: '',
  district: '',
  city: '',
  state: '',
  notes: '',
};

export function ClienteForm() {
  const { id } = useParams();
  const isEdit = !!id;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showMessage } = useSnackbar();
  const [form, setForm] = useState(empty);

  const { data: customer } = useQuery({
    queryKey: ['customers', 'detail', id],
    queryFn: () => api.get<Customer>(`/customers/${id}`).then((r) => r.data),
    enabled: isEdit,
  });

  useEffect(() => {
    if (customer) {
      setForm({
        name: customer.name ?? '',
        personType: customer.personType ?? 'FISICA',
        document: customer.document ?? '',
        phone: customer.phone ?? '',
        email: customer.email ?? '',
        zipCode: customer.zipCode ?? '',
        street: customer.street ?? '',
        number: customer.number ?? '',
        complement: customer.complement ?? '',
        district: customer.district ?? '',
        city: customer.city ?? '',
        state: customer.state ?? '',
        notes: customer.notes ?? '',
      });
    }
  }, [customer]);

  const saveMutation = useMutation({
    mutationFn: (data: typeof empty) => {
      const payload = Object.fromEntries(
        Object.entries(data).map(([k, v]) => [k, v === '' ? null : v])
      );
      return isEdit ? api.put(`/customers/${id}`, payload) : api.post('/customers', payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      showMessage(isEdit ? 'Cliente atualizado.' : 'Cliente cadastrado.');
      navigate('/clientes');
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
        {isEdit ? 'Editar Cliente' : 'Novo Cliente'}
      </Typography>

      <Paper sx={{ p: 3 }}>
        <Stack spacing={2}>
          <Stack direction="row" spacing={2}>
            <TextField label="Nome *" value={form.name} onChange={set('name')} fullWidth required />
            <TextField select label="Tipo" value={form.personType} onChange={set('personType')} sx={{ width: 200 }}>
              <MenuItem value="FISICA">Pessoa Física</MenuItem>
              <MenuItem value="JURIDICA">Pessoa Jurídica</MenuItem>
            </TextField>
          </Stack>
          <Stack direction="row" spacing={2}>
            <TextField
              label={form.personType === 'FISICA' ? 'CPF' : 'CNPJ'}
              value={form.document}
              onChange={set('document')}
              fullWidth
            />
            <TextField label="Telefone" value={form.phone} onChange={set('phone')} fullWidth />
          </Stack>
          <TextField label="E-mail" type="email" value={form.email} onChange={set('email')} fullWidth />

          <Typography variant="subtitle2" color="text.secondary">
            Endereço
          </Typography>
          <Stack direction="row" spacing={2}>
            <TextField label="CEP" value={form.zipCode} onChange={set('zipCode')} sx={{ width: 180 }} />
            <TextField label="Rua" value={form.street} onChange={set('street')} fullWidth />
            <TextField label="Número" value={form.number} onChange={set('number')} sx={{ width: 140 }} />
          </Stack>
          <Stack direction="row" spacing={2}>
            <TextField label="Complemento" value={form.complement} onChange={set('complement')} fullWidth />
            <TextField label="Bairro" value={form.district} onChange={set('district')} fullWidth />
          </Stack>
          <Stack direction="row" spacing={2}>
            <TextField label="Cidade" value={form.city} onChange={set('city')} fullWidth />
            <TextField label="UF" value={form.state} onChange={set('state')} inputProps={{ maxLength: 2 }} sx={{ width: 100 }} />
          </Stack>

          <TextField label="Observações" value={form.notes} onChange={set('notes')} multiline rows={3} fullWidth />

          <Stack direction="row" spacing={2} justifyContent="flex-end">
            <Button onClick={() => navigate('/clientes')}>Cancelar</Button>
            <Button type="submit" variant="contained" disabled={saveMutation.isPending}>
              Salvar
            </Button>
          </Stack>
        </Stack>
      </Paper>
    </Box>
  );
}
