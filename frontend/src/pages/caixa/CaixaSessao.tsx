import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import InputAdornment from '@mui/material/InputAdornment';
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
import Alert from '@mui/material/Alert';
import LockOpenIcon from '@mui/icons-material/LockOpen';
import LockIcon from '@mui/icons-material/Lock';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import { api, getErrorMessage } from '../../lib/api';
import { cashMovementLabels, formatBRL, formatDateTime } from '../../lib/format';
import { CashSession } from '../../types';
import { useSnackbar } from '../../components/SnackbarProvider';

type DialogKind = 'open' | 'close' | 'SANGRIA' | 'SUPRIMENTO' | null;

export function CaixaSessao() {
  const [dialog, setDialog] = useState<DialogKind>(null);
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const queryClient = useQueryClient();
  const { showMessage } = useSnackbar();

  const { data: session } = useQuery({
    queryKey: ['cash', 'current'],
    queryFn: () => api.get<CashSession | null>('/cash/current').then((r) => r.data),
  });

  const { data: sessions = [] } = useQuery({
    queryKey: ['cash', 'sessions'],
    queryFn: () => api.get<CashSession[]>('/cash/sessions').then((r) => r.data),
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['cash'] });
  };

  const actionMutation = useMutation({
    mutationFn: () => {
      const value = Number(amount);
      if (dialog === 'open') return api.post('/cash/open', { amount: value });
      if (dialog === 'close') return api.post('/cash/close', { amount: value });
      return api.post('/cash/movements', { type: dialog, amount: value, description: description || null });
    },
    onSuccess: (res) => {
      invalidate();
      if (dialog === 'close') {
        const diff = res.data.difference as number;
        const msg =
          diff === 0
            ? 'Caixa fechado sem diferença. ✔'
            : `Caixa fechado com diferença de ${formatBRL(diff)} (${diff > 0 ? 'sobra' : 'falta'}).`;
        showMessage(msg, diff === 0 ? 'success' : 'warning');
      } else {
        showMessage('Operação registrada.');
      }
      setDialog(null);
      setAmount('');
      setDescription('');
    },
    onError: (err) => showMessage(getErrorMessage(err), 'error'),
  });

  const dialogTitles: Record<string, string> = {
    open: 'Abrir Caixa',
    close: 'Fechar Caixa',
    SANGRIA: 'Sangria (retirada de dinheiro)',
    SUPRIMENTO: 'Suprimento (reforço de troco)',
  };

  return (
    <Box>
      <Typography variant="h5" sx={{ mb: 2 }}>
        Caixa
      </Typography>

      {session ? (
        <Paper sx={{ p: 3, mb: 3 }}>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={3} alignItems={{ md: 'center' }}>
            <Box sx={{ flex: 1 }}>
              <Chip label="CAIXA ABERTO" color="success" sx={{ mb: 1 }} />
              <Typography variant="body2" color="text.secondary">
                Aberto em {formatDateTime(session.openedAt)}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Abertura: {formatBRL(session.openingAmount)}
              </Typography>
            </Box>
            <Box>
              <Typography variant="body2" color="text.secondary">
                Saldo esperado em dinheiro
              </Typography>
              <Typography variant="h4" color="primary">
                {formatBRL(session.expectedAmount)}
              </Typography>
            </Box>
            <Stack spacing={1}>
              <Stack direction="row" spacing={1}>
                <Button
                  variant="outlined"
                  color="warning"
                  startIcon={<ArrowDownwardIcon />}
                  onClick={() => setDialog('SANGRIA')}
                >
                  Sangria
                </Button>
                <Button
                  variant="outlined"
                  color="success"
                  startIcon={<ArrowUpwardIcon />}
                  onClick={() => setDialog('SUPRIMENTO')}
                >
                  Suprimento
                </Button>
              </Stack>
              <Button variant="contained" color="error" startIcon={<LockIcon />} onClick={() => setDialog('close')}>
                Fechar Caixa
              </Button>
            </Stack>
          </Stack>
        </Paper>
      ) : (
        <Paper sx={{ p: 3, mb: 3 }}>
          <Stack direction="row" spacing={2} alignItems="center" justifyContent="space-between">
            <Alert severity="info" sx={{ flex: 1 }}>
              Nenhum caixa aberto no momento.
            </Alert>
            <Button variant="contained" size="large" startIcon={<LockOpenIcon />} onClick={() => setDialog('open')}>
              Abrir Caixa
            </Button>
          </Stack>
        </Paper>
      )}

      {session?.movements && session.movements.length > 0 && (
        <>
          <Typography variant="h6" sx={{ mb: 1 }}>
            Movimentações da sessão atual
          </Typography>
          <TableContainer component={Paper} sx={{ mb: 3 }}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Data/Hora</TableCell>
                  <TableCell>Tipo</TableCell>
                  <TableCell>Descrição</TableCell>
                  <TableCell align="right">Valor</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {session.movements.map((m) => (
                  <TableRow key={m.id} hover>
                    <TableCell>{formatDateTime(m.createdAt)}</TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        label={cashMovementLabels[m.type]}
                        color={
                          m.type === 'VENDA' || m.type === 'SUPRIMENTO' || m.type === 'ABERTURA'
                            ? 'success'
                            : m.type === 'SANGRIA' || m.type === 'ESTORNO'
                              ? 'warning'
                              : 'default'
                        }
                        variant="outlined"
                      />
                    </TableCell>
                    <TableCell>{m.description ?? '—'}</TableCell>
                    <TableCell align="right">{formatBRL(m.amount)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </>
      )}

      <Typography variant="h6" sx={{ mb: 1 }}>
        Histórico de sessões
      </Typography>
      <TableContainer component={Paper}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Abertura</TableCell>
              <TableCell>Fechamento</TableCell>
              <TableCell align="right">Valor inicial</TableCell>
              <TableCell align="right">Esperado</TableCell>
              <TableCell align="right">Contado</TableCell>
              <TableCell align="right">Diferença</TableCell>
              <TableCell align="center">Vendas</TableCell>
              <TableCell align="center">Status</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {sessions.map((s) => (
              <TableRow key={s.id} hover>
                <TableCell>{formatDateTime(s.openedAt)}</TableCell>
                <TableCell>{formatDateTime(s.closedAt)}</TableCell>
                <TableCell align="right">{formatBRL(s.openingAmount)}</TableCell>
                <TableCell align="right">{s.expectedAmount != null ? formatBRL(s.expectedAmount) : '—'}</TableCell>
                <TableCell align="right">{s.closingAmount != null ? formatBRL(s.closingAmount) : '—'}</TableCell>
                <TableCell align="right">
                  {s.difference != null ? (
                    <Typography
                      component="span"
                      variant="body2"
                      color={s.difference === 0 ? 'success.main' : 'error.main'}
                    >
                      {formatBRL(s.difference)}
                    </Typography>
                  ) : (
                    '—'
                  )}
                </TableCell>
                <TableCell align="center">{s._count?.sales ?? 0}</TableCell>
                <TableCell align="center">
                  <Chip
                    size="small"
                    label={s.status === 'ABERTO' ? 'Aberto' : 'Fechado'}
                    color={s.status === 'ABERTO' ? 'success' : 'default'}
                  />
                </TableCell>
              </TableRow>
            ))}
            {sessions.length === 0 && (
              <TableRow>
                <TableCell colSpan={8} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                  Nenhuma sessão de caixa registrada.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <Dialog open={!!dialog} onClose={() => setDialog(null)} fullWidth maxWidth="xs">
        <DialogTitle>{dialog ? dialogTitles[dialog] : ''}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            {dialog === 'close' && session && (
              <Alert severity="info">
                Saldo esperado: <strong>{formatBRL(session.expectedAmount)}</strong>. Informe o valor contado na
                gaveta.
              </Alert>
            )}
            <TextField
              autoFocus
              label={dialog === 'close' ? 'Valor contado' : 'Valor'}
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              fullWidth
              InputProps={{ startAdornment: <InputAdornment position="start">R$</InputAdornment> }}
              inputProps={{ step: '0.01', min: 0 }}
            />
            {(dialog === 'SANGRIA' || dialog === 'SUPRIMENTO') && (
              <TextField
                label="Descrição"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                fullWidth
                placeholder={dialog === 'SANGRIA' ? 'Ex: depósito bancário' : 'Ex: troco adicional'}
              />
            )}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialog(null)}>Cancelar</Button>
          <Button
            variant="contained"
            disabled={amount === '' || Number(amount) < 0 || actionMutation.isPending}
            onClick={() => actionMutation.mutate()}
          >
            Confirmar
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
