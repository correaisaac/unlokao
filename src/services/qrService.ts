import QRCode from 'qrcode';
import type { KeyRecord } from '../types/key';
import type { UserRecord } from '../types/user';

export interface QrCodeImage {
  dataUrl: string;
}

/**
 * Os QR Codes apontam para telas que buscam os dados na API em tempo real
 * (chave → tela de registro; usuário → cadastro). Assim a leitura nunca mostra
 * informação desatualizada (ex.: status da chave mudou depois da etiqueta impressa).
 */
function registrationUrl(keyId: string): string {
  return QR_TEST_URL ?? `${window.location.origin}/registro/${encodeURIComponent(keyId)}`;
}

function userProfileUrl(userId: string): string {
  return QR_TEST_URL ?? `${window.location.origin}/usuarios/${encodeURIComponent(userId)}`;
}

/**
 * Só para testar a leitura: com `VITE_QR_TEST_URL` definido (ex: no `.env.local`), todo QR Code gerado
 * aponta para esse link no lugar da chave/pessoa. O leitor da guarita não reconhece esses QR Codes.
 */
const QR_TEST_URL: string | undefined = import.meta.env.VITE_QR_TEST_URL || undefined;
if (QR_TEST_URL) console.warn(`[qrService] QR Codes de teste apontando para ${QR_TEST_URL}`);

const QR_OPTIONS: QRCode.QRCodeToDataURLOptions = {
  errorCorrectionLevel: 'M',
  margin: 2,
  width: 320,
  color: { dark: '#10202e', light: '#ffffff' },
};

/** Monta a etiqueta (QR + título + subtítulo) num canvas, pronta para baixar ou imprimir. */
async function buildLabelCanvas(url: string, title: string, subtitle: string): Promise<HTMLCanvasElement> {
  const qrSize = 280;
  const qrCanvas = document.createElement('canvas');
  await QRCode.toCanvas(qrCanvas, url, { ...QR_OPTIONS, width: qrSize });

  const padding = 24;
  const canvas = document.createElement('canvas');
  canvas.width = qrSize + padding * 2;
  canvas.height = qrSize + padding * 2 + 84;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas 2d não disponível');

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(qrCanvas, padding, padding, qrSize, qrSize);

  ctx.fillStyle = '#10202e';
  ctx.textAlign = 'center';
  ctx.font = 'bold 22px "IBM Plex Sans", sans-serif';
  ctx.fillText(title, canvas.width / 2, padding + qrSize + 36);

  ctx.fillStyle = '#566676';
  ctx.font = '15px "IBM Plex Sans", sans-serif';
  ctx.fillText(subtitle, canvas.width / 2, padding + qrSize + 62);

  return canvas;
}

function downloadCanvas(canvas: HTMLCanvasElement, filename: string) {
  const link = document.createElement('a');
  link.href = canvas.toDataURL('image/png');
  link.download = filename;
  link.click();
}

async function openPrintWindow(url: string, title: string): Promise<void> {
  const printWindow = window.open('', '_blank', 'width=420,height=560');
  if (!printWindow) throw new Error('Não foi possível abrir a janela de impressão.');

  try {
    const canvas = await buildLabelCanvas(url, title, '');
    const dataUrl = canvas.toDataURL('image/png');

    printWindow.document.write(`<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="UTF-8" />
    <title>Etiqueta — ${title}</title>
    <style>
      body { margin: 0; display: flex; align-items: center; justify-content: center; min-height: 100vh; }
      img { width: 280px; height: auto; }
    </style>
  </head>
  <body>
    <img src="${dataUrl}" alt="Etiqueta de ${title}" />
  </body>
</html>`);
    printWindow.document.close();
    printWindow.focus();
    printWindow.onload = () => printWindow.print();
  } catch (error) {
    printWindow.close();
    throw error;
  }
}

export const qrService = {
  async getQrCode(keyId: string): Promise<QrCodeImage> {
    const dataUrl = await QRCode.toDataURL(registrationUrl(keyId), QR_OPTIONS);
    return { dataUrl };
  },

  /** Baixa a etiqueta da chave (QR + código + local) como PNG. */
  async downloadPng(key: KeyRecord): Promise<void> {
    const place = key.block ? `${key.room} · Bloco ${key.block}` : key.room;
    const canvas = await buildLabelCanvas(registrationUrl(key.id), `#${key.code}`, place);
    downloadCanvas(canvas, `chave-${key.code}-qrcode.png`);
  },

  /** Abre a etiqueta da chave numa janela de impressão. */
  async printLabel(key: KeyRecord): Promise<void> {
    await openPrintWindow(registrationUrl(key.id), `#${key.code}`);
  },

  async getUserQrCode(userId: string): Promise<QrCodeImage> {
    const dataUrl = await QRCode.toDataURL(userProfileUrl(userId), QR_OPTIONS);
    return { dataUrl };
  },

  /** Baixa a carteirinha do usuário (QR + nome + matrícula) como PNG. */
  async downloadUserPng(user: Pick<UserRecord, 'id' | 'name' | 'registration'>): Promise<void> {
    const canvas = await buildLabelCanvas(userProfileUrl(user.id), user.name, `Matrícula ${user.registration}`);
    downloadCanvas(canvas, `usuario-${user.registration}-qrcode.png`);
  },
};
