import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import basicSsl from '@vitejs/plugin-basic-ssl';

/**
 * `npm run dev:celular` (modo `celular`) abre o front em HTTPS na rede local, para testar o leitor de
 * QR Code com a câmera do celular — o navegador só libera a câmera em HTTPS (ou em localhost).
 * Nesse modo o front chama a API por `/api` (ver `.env.celular`) e o Vite repassa para o Phoenix local:
 * mesma origem, então não precisa mexer no CORS da API nem misturar HTTPS com HTTP.
 */
export default defineConfig(({ mode }) => ({
  plugins: [react(), ...(mode === 'celular' ? [basicSsl()] : [])],
  server: {
    host: mode === 'celular' ? true : undefined,
    proxy: {
      '/api': 'http://localhost:4000',
    },
  },
}));
