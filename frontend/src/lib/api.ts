import axios from 'axios';

export const api = axios.create({
  baseURL: 'http://localhost:3333/api',
});

/** Extrai a mensagem de erro amigável vinda do backend. */
export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    return (error.response?.data as { error?: string })?.error ?? error.message;
  }
  if (error instanceof Error) return error.message;
  return 'Erro inesperado.';
}
