import QRCode from 'qrcode';
import type { KeyRecord, QrCodeImage } from '../types/key';

/**
 * O QR Code aponta para a tela de registro (`/registro/:chaveId`), que busca os dados
 * da chave na API em tempo real. Assim a leitura nunca mostra informação desatualizada
 * (ex.: status mudou entre a impressão da etiqueta e a leitura).
 */
function registrationUrl(keyId: string): string {
  return `${window.location.origin}/registro/${encodeURIComponent(keyId)}`;
}

const QR_OPTIONS: QRCode.QRCodeToDataURLOptions = {
  errorCorrectionLevel: 'M',
  margin: 2,
  width: 320,
  color: { dark: '#10202e', light: '#ffffff' },
};

/** Monta a etiqueta (QR + texto) num canvas, pronta para baixar ou imprimir. */
async function buildLabelCanvas(key: KeyRecord): Promise<HTMLCanvasElement> {
  const qrSize = 280;
  const qrCanvas = document.createElement('canvas');
  await QRCode.toCanvas(qrCanvas, registrationUrl(key.id), { ...QR_OPTIONS, width: qrSize });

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
  ctx.fillText(`#${key.code}`, canvas.width / 2, padding + qrSize + 36);

  ctx.fillStyle = '#566676';
  ctx.font = '15px "IBM Plex Sans", sans-serif';
  const place = key.block ? `${key.room} · Bloco ${key.block}` : key.room;
  ctx.fillText(place, canvas.width / 2, padding + qrSize + 62);

  return canvas;
}

function downloadCanvas(canvas: HTMLCanvasElement, filename: string) {
  const link = document.createElement('a');
  link.href = canvas.toDataURL('image/png');
  link.download = filename;
  link.click();
}

export const qrService = {
  async getQrCode(keyId: string): Promise<QrCodeImage> {
    const dataUrl = await QRCode.toDataURL(registrationUrl(keyId), QR_OPTIONS);
    return { dataUrl };
  },

  /** Baixa a etiqueta (QR + código + local) como PNG. */
  async downloadPng(key: KeyRecord): Promise<void> {
    const canvas = await buildLabelCanvas(key);
    downloadCanvas(canvas, `chave-${key.code}-qrcode.png`);
  },

  /** Abre a etiqueta numa janela de impressão. */
  async printLabel(key: KeyRecord): Promise<void> {
    const printWindow = window.open('', '_blank', 'width=420,height=560');
    if (!printWindow) throw new Error('Não foi possível abrir a janela de impressão.');

    try {
      const canvas = await buildLabelCanvas(key);
      const dataUrl = canvas.toDataURL('image/png');

      printWindow.document.write(`<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="UTF-8" />
    <title>Etiqueta — chave #${key.code}</title>
    <style>
      body { margin: 0; display: flex; align-items: center; justify-content: center; min-height: 100vh; }
      img { width: 280px; height: auto; }
    </style>
  </head>
  <body>
    <img src="${dataUrl}" alt="Etiqueta da chave #${key.code}" />
  </body>
</html>`);
      printWindow.document.close();
      printWindow.focus();
      printWindow.onload = () => printWindow.print();
    } catch (error) {
      printWindow.close();
      throw error;
    }
  },
};
