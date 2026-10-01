import { useState } from 'react';
import { DownloadIcon, QrIcon, RefreshIcon } from '../../components/icons';
import Button from '../../components/ui/Button';
import { Alert, Skeleton } from '../../components/ui/Feedback';
import { useUserQrCode } from '../../hooks/useUsers';
import { qrService } from '../../services/qrService';
import type { UserRecord } from '../../types/user';

/** Card lateral "QR Code de Identificação". `null` (cadastro novo) mostra o estado vazio. */
export default function UserQrPanel({ user }: { user: UserRecord | null }) {
  const { data: qr, error, loading, reload } = useUserQrCode(user?.id);
  const [actionError, setActionError] = useState<string | null>(null);

  const handleDownload = async () => {
    if (!user) return;
    setActionError(null);
    try {
      await qrService.downloadUserPng(user);
    } catch {
      setActionError('Não foi possível baixar o PNG do QR Code.');
    }
  };

  return (
    <section className="panel">
      <h2>QR Code de Identificação</h2>

      {!user ? (
        <div className="qr-empty">
          <span className="qr-empty__icon">
            <QrIcon width={28} height={28} />
          </span>
          <p>O QR Code é gerado quando você salva o cadastro. Depois disso, baixe e entregue à pessoa (ex: carteirinha).</p>
        </div>
      ) : (
        <>
          <div className="qr-box">
            {loading && <Skeleton width="100%" height="100%" />}
            {!loading && qr && <img src={qr.dataUrl} alt={`QR Code de identificação de ${user.name}`} />}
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
            Ao ler este código na retirada de uma chave, o sistema identifica a pessoa automaticamente.
          </p>

          {actionError && <Alert tone="error">{actionError}</Alert>}

          <div className="qr-actions">
            <Button variant="secondary" icon={<DownloadIcon width={18} height={18} />} disabled={!qr} onClick={handleDownload}>
              Baixar PNG
            </Button>
          </div>
        </>
      )}
    </section>
  );
}
