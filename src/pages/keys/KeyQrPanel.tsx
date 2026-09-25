import { useState } from 'react';
import { DownloadIcon, PrinterIcon, QrIcon, RefreshIcon } from '../../components/icons';
import Button from '../../components/ui/Button';
import { Alert, Skeleton } from '../../components/ui/Feedback';
import { useQrCode } from '../../hooks/useKeys';
import { qrService } from '../../services/qrService';
import type { KeyRecord } from '../../types/key';

/** Card lateral "QR Code de Acesso". Sem `keyRecord` (modo de criação) mostra o estado vazio. */
export default function KeyQrPanel({ keyRecord }: { keyRecord: KeyRecord | null }) {
  const { data: qr, error, loading, reload } = useQrCode(keyRecord?.id);
  const [actionError, setActionError] = useState<string | null>(null);

  const run = (task: () => Promise<void>, failure: string) => async () => {
    setActionError(null);
    try {
      await task();
    } catch {
      setActionError(failure);
    }
  };

  return (
    <section className="panel">
      <h2>QR Code de Acesso</h2>

      {!keyRecord ? (
        <div className="qr-empty">
          <span className="qr-empty__icon">
            <QrIcon width={28} height={28} />
          </span>
          <p>
            O QR Code é gerado quando você salva a chave. Depois disso, imprima a etiqueta e cole na chave ou na porta
            da sala.
          </p>
        </div>
      ) : (
        <>
          <div className="qr-box">
            {loading && <Skeleton width="100%" height="100%" />}
            {!loading && qr && <img src={qr.dataUrl} alt={`QR Code de acesso da chave #${keyRecord.code}`} />}
            {!loading && error !== null && (
              <div className="qr-box__error">
                <p>Não foi possível gerar o QR Code.</p>
                <Button variant="secondary" icon={<RefreshIcon width={16} height={16} />} onClick={reload}>
                  Tentar de novo
                </Button>
              </div>
            )}
          </div>

          <p className="qr-text">
            Imprima este código e cole na chave ou na porta da sala. Ao ler o código, o sistema registra a retirada ou a
            devolução.
          </p>

          {actionError && <Alert tone="error">{actionError}</Alert>}

          <div className="qr-actions">
            <Button
              variant="secondary"
              icon={<PrinterIcon width={18} height={18} />}
              disabled={!qr}
              onClick={run(() => qrService.printLabel(keyRecord), 'Não foi possível abrir a etiqueta para impressão.')}
            >
              Imprimir Etiqueta
            </Button>
            <Button
              variant="secondary"
              icon={<DownloadIcon width={18} height={18} />}
              disabled={!qr}
              onClick={run(() => qrService.downloadPng(keyRecord), 'Não foi possível baixar o PNG do QR Code.')}
            >
              Baixar PNG
            </Button>
          </div>
        </>
      )}
    </section>
  );
}
