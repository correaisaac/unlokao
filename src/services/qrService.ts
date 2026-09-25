import type { KeyRecord, QrCodeImage } from '../types/key';

/**
 * Placeholders: a geração real do QR Code (e a impressão/download) fica para a integração com o backend.
 * A imagem abaixo é apenas um desenho fictício, não um QR Code legível.
 */

const GRID = 21;

function fakeQrSvg(seed: string): string {
  let hash = 0;
  for (const char of seed) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;

  const inFinder = (x: number, y: number) =>
    (x < 8 && y < 8) || (x >= GRID - 8 && y < 8) || (x < 8 && y >= GRID - 8);

  let cells = '';
  for (let y = 0; y < GRID; y++) {
    for (let x = 0; x < GRID; x++) {
      if (inFinder(x, y)) continue;
      hash = (hash * 1103515245 + 12345) >>> 0;
      if ((hash >>> 16) % 2 === 0) cells += `<rect x="${x}" y="${y}" width="1" height="1"/>`;
    }
  }

  const finder = (x: number, y: number) =>
    `<rect x="${x}" y="${y}" width="7" height="7"/><rect x="${x + 1}" y="${y + 1}" width="5" height="5" fill="#fff"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3"/>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1 -1 ${GRID + 2} ${GRID + 2}" shape-rendering="crispEdges"><rect x="-1" y="-1" width="${GRID + 2}" height="${GRID + 2}" fill="#fff"/><g fill="#10202e">${cells}${finder(0, 0)}${finder(GRID - 7, 0)}${finder(0, GRID - 7)}</g></svg>`;
}

export const qrService = {
  async getQrCode(keyId: string): Promise<QrCodeImage> {
    await new Promise((resolve) => setTimeout(resolve, 400));
    return { dataUrl: `data:image/svg+xml;utf8,${encodeURIComponent(fakeQrSvg(keyId))}` };
  },

  /** Placeholder: gerar e baixar o PNG do QR Code. */
  async downloadPng(_key: KeyRecord): Promise<void> {},

  /** Placeholder: abrir a etiqueta para impressão. */
  async printLabel(_key: KeyRecord): Promise<void> {},
};
