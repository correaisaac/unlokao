import { useState } from 'react';
import { DownloadIcon, RefreshIcon } from '../icons';
import Button from '../ui/Button';
import { Alert, Skeleton } from '../ui/Feedback';
import { useAsyncData } from '../../hooks/useAsyncData';
import { useUserQrCode } from '../../hooks/useUsers';
import { authService } from '../../services/authService';
import { qrService } from '../../services/qrService';
import '../ui/FormPage.css';
import './IdCardPanel.css';

/**
 * QR Code de identificação de quem está logado — o mesmo em qualquer tela que o mostre
 * ("Minha carteirinha" e a aba "Perfil" de Configurações): é com ele que o guarda confirma
 * quem está retirando ou devolvendo a chave (lê o QR da chave, depois este).
 */
export default function IdCardPanel({ userId }: { userId: string }) {
  const { data: qr, error, loading, reload } = useUserQrCode(userId);
  const { data: account } = useAsyncData(() => authService.me(), [userId]);
  const [downloadError, setDownloadError] = useState(false);

  const handleDownload = async () => {
    if (!account) return;
    setDownloadError(false);
    try {
      await qrService.downloadUserPng({ id: account.id, name: account.nome, registration: account.matricula });
    } catch {
      setDownloadError(true);
    }
  };

  return (
    <section className="panel id-card" aria-labelledby="id-card-title">
      <h2 id="id-card-title">Sua carteirinha</h2>

      <div className="qr-box id-card__qr">
        {loading && <Skeleton width="100%" height="100%" />}
        {!loading && qr && <img src={qr.dataUrl} alt="QR Code de identificação" />}
        {!loading && error !== null && (
          <div className="qr-box__error">
            <p>Não foi possível gerar o QR Code.</p>
            <Button variant="secondary" icon={<RefreshIcon width={16} height={16} />} onClick={reload}>
              Tentar de novo
            </Button>
          </div>
        )}
      </div>

      {account ? (
        <p className="id-card__who">
          <strong>{account.nome}</strong>
          <span>Matrícula {account.matricula}</span>
        </p>
      ) : (
        <div className="id-card__who">
          <Skeleton width={160} />
          <Skeleton width={110} height={12} />
        </div>
      )}

      <p className="qr-text">
        Na guarita, mostre este QR Code ao guarda: ele lê o QR da chave e o seu, e a chave fica registrada no seu nome
        até a devolução.
      </p>

      {downloadError && <Alert tone="error">Não foi possível baixar o PNG do QR Code.</Alert>}

      <div className="qr-actions">
        <Button
          variant="secondary"
          icon={<DownloadIcon width={18} height={18} />}
          disabled={!qr || !account}
          onClick={handleDownload}
        >
          Baixar PNG
        </Button>
      </div>
    </section>
  );
}
