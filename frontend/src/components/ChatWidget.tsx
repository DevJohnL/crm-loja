import { FormEvent, useEffect, useRef, useState } from 'react';
import axios from 'axios';
import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import Fab from '@mui/material/Fab';
import IconButton from '@mui/material/IconButton';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import Tooltip from '@mui/material/Tooltip';
import SmartToyIcon from '@mui/icons-material/SmartToy';
import CloseIcon from '@mui/icons-material/Close';
import SendIcon from '@mui/icons-material/Send';
import DeleteSweepIcon from '@mui/icons-material/DeleteSweep';

const IA_URL = 'http://localhost:8000/perguntar';

interface ChatMessage {
  role: 'user' | 'agent' | 'error';
  text: string;
}

const welcome: ChatMessage = {
  role: 'agent',
  text: 'Olá! Sou o assistente da loja. Pergunte algo como "Qual o produto mais vendido?" ou "Como está o estoque crítico?"',
};

export function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([welcome]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, loading, open]);

  useEffect(() => {
    if (open && !loading) inputRef.current?.focus();
  }, [open, loading]);

  const send = async (e: FormEvent) => {
    e.preventDefault();
    const pergunta = input.trim();
    if (!pergunta || loading) return;

    setMessages((prev) => [...prev, { role: 'user', text: pergunta }]);
    setInput('');
    setLoading(true);

    try {
      // o agente roda um LLM local — respostas podem demorar; espera de até 10 minutos
      const { data } = await axios.post<{ resposta: string }>(
        IA_URL,
        { pergunta },
        { timeout: 600_000 }
      );
      setMessages((prev) => [...prev, { role: 'agent', text: data.resposta }]);
    } catch (err) {
      const detail =
        axios.isAxiosError(err) && err.code === 'ERR_NETWORK'
          ? 'Não consegui conectar ao agente. Verifique se ele está rodando em http://localhost:8000.'
          : axios.isAxiosError(err) && err.code === 'ECONNABORTED'
            ? 'O agente demorou mais de 10 minutos para responder. Tente uma pergunta mais simples.'
            : 'O agente retornou um erro. Tente novamente.';
      setMessages((prev) => [...prev, { role: 'error', text: detail }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Painel do chat */}
      {open && (
        <Paper
          elevation={8}
          sx={{
            position: 'fixed',
            bottom: 96,
            right: 24,
            width: 380,
            maxWidth: 'calc(100vw - 48px)',
            height: 520,
            maxHeight: 'calc(100vh - 140px)',
            display: 'flex',
            flexDirection: 'column',
            borderRadius: 3,
            overflow: 'hidden',
            zIndex: (t) => t.zIndex.drawer + 2,
          }}
        >
          {/* Cabeçalho */}
          <Box
            sx={{
              p: 1.5,
              bgcolor: 'primary.main',
              color: 'primary.contrastText',
              display: 'flex',
              alignItems: 'center',
              gap: 1,
            }}
          >
            <SmartToyIcon />
            <Box sx={{ flex: 1 }}>
              <Typography variant="subtitle1" sx={{ lineHeight: 1.2 }}>
                Assistente IA
              </Typography>
              <Typography variant="caption" sx={{ opacity: 0.8 }}>
                Analista da loja
              </Typography>
            </Box>
            <Tooltip title="Limpar conversa">
              <IconButton size="small" sx={{ color: 'inherit' }} onClick={() => setMessages([welcome])}>
                <DeleteSweepIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <IconButton size="small" sx={{ color: 'inherit' }} onClick={() => setOpen(false)}>
              <CloseIcon fontSize="small" />
            </IconButton>
          </Box>

          {/* Mensagens */}
          <Box ref={scrollRef} sx={{ flex: 1, overflowY: 'auto', p: 1.5, bgcolor: 'grey.50' }}>
            <Stack spacing={1}>
              {messages.map((m, i) => (
                <Box
                  key={i}
                  sx={{
                    alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
                    maxWidth: '85%',
                    px: 1.5,
                    py: 1,
                    borderRadius: 2,
                    borderTopRightRadius: m.role === 'user' ? 0 : 16,
                    borderTopLeftRadius: m.role === 'user' ? 16 : 0,
                    bgcolor:
                      m.role === 'user' ? 'primary.main' : m.role === 'error' ? 'error.light' : 'background.paper',
                    color: m.role === 'user' ? 'primary.contrastText' : 'text.primary',
                    boxShadow: 1,
                  }}
                >
                  <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                    {m.text}
                  </Typography>
                </Box>
              ))}
              {loading && (
                <Box
                  sx={{
                    alignSelf: 'flex-start',
                    px: 1.5,
                    py: 1,
                    borderRadius: 2,
                    bgcolor: 'background.paper',
                    boxShadow: 1,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1,
                  }}
                >
                  <CircularProgress size={14} />
                  <Typography variant="body2" color="text.secondary">
                    Analisando os dados...
                  </Typography>
                </Box>
              )}
            </Stack>
          </Box>

          {/* Entrada */}
          <Box
            component="form"
            onSubmit={send}
            sx={{ p: 1.5, display: 'flex', gap: 1, alignItems: 'flex-end', bgcolor: 'background.paper' }}
          >
            <TextField
              inputRef={inputRef}
              fullWidth
              size="small"
              multiline
              maxRows={5}
              placeholder="Pergunte algo sobre a loja..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                // Enter envia; Shift+Enter quebra linha
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  send(e);
                }
              }}
              disabled={loading}
            />
            <IconButton type="submit" color="primary" disabled={!input.trim() || loading}>
              <SendIcon />
            </IconButton>
          </Box>
        </Paper>
      )}

      {/* Botão flutuante */}
      <Fab
        color="primary"
        onClick={() => setOpen((o) => !o)}
        sx={{ position: 'fixed', bottom: 24, right: 24, zIndex: (t) => t.zIndex.drawer + 2 }}
      >
        {open ? <CloseIcon /> : <SmartToyIcon />}
      </Fab>
    </>
  );
}
