import { useEffect, useRef, useState } from 'react';
import QrScanner from 'qr-scanner';
import { AlertIcon, QrIcon, RefreshIcon } from '../icons';
import Button from './Button';
import './QrCameraScanner.css';

type CameraState = 'starting' | 'running' | 'denied' | 'unavailable' | 'insecure';

interface QrCameraScannerProps {
  /** Texto lido do QR Code. Chamado uma vez por leitura (o mesmo código não repete em seguida). */
  onScan: (text: string) => void;
  /** Enquanto `true` a câmera continua aberta, mas as leituras são ignoradas (ex: conferindo na API). */
  paused?: boolean;
  /** Descrição para leitores de tela (ex: "Câmera para ler o QR Code da chave"). */
  label: string;
}

/** Tempo em que o mesmo código é ignorado, para não disparar várias vezes com o QR parado na frente. */
const REPEAT_WINDOW_MS = 3000;

const MESSAGES: Record<Exclude<CameraState, 'starting' | 'running'>, string> = {
  denied: 'O navegador não deu acesso à câmera. Libere a câmera nas permissões do site e tente de novo.',
  unavailable: 'Nenhuma câmera encontrada neste aparelho. Use o leitor USB ou digite o código no campo abaixo.',
  insecure:
    'A câmera só funciona com o sistema aberto em HTTPS (ou em localhost). Use o leitor USB ou digite o código abaixo.',
};

/** Leitor de QR Code pela câmera (traseira, no celular). O campo de texto da tela continua como alternativa. */
export default function QrCameraScanner({ onScan, paused = false, label }: QrCameraScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [state, setState] = useState<CameraState>('starting');
  const [attempt, setAttempt] = useState(0);

  // Refs para o callback do scanner (criado uma vez) sempre ver os valores atuais.
  const onScanRef = useRef(onScan);
  onScanRef.current = onScan;
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const lastRead = useRef<{ text: string; at: number } | null>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (!window.isSecureContext) {
      setState('insecure');
      return;
    }

    setState('starting');
    const scanner = new QrScanner(
      video,
      ({ data }) => {
        if (pausedRef.current || !data) return;
        const now = Date.now();
        if (lastRead.current && lastRead.current.text === data && now - lastRead.current.at < REPEAT_WINDOW_MS) return;
        lastRead.current = { text: data, at: now };
        navigator.vibrate?.(60);
        onScanRef.current(data);
      },
      {
        preferredCamera: 'environment',
        highlightScanRegion: true,
        highlightCodeOutline: true,
        maxScansPerSecond: 8,
        returnDetailedScanResult: true,
      },
    );

    let cancelled = false;
    scanner
      .start()
      .then(() => {
        if (!cancelled) setState('running');
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        const text = String(error);
        setState(/NotAllowed|Permission|denied/i.test(text) ? 'denied' : 'unavailable');
      });

    return () => {
      cancelled = true;
      scanner.destroy();
    };
  }, [attempt]);

  const failed = state === 'denied' || state === 'unavailable' || state === 'insecure';

  return (
    <div className="qr-camera">
      <div className={`qr-camera__frame${failed ? ' qr-camera__frame--off' : ''}`}>
        <video ref={videoRef} className="qr-camera__video" muted playsInline aria-label={label} />
        {state === 'starting' && (
          <div className="qr-camera__overlay" role="status">
            <QrIcon width={28} height={28} />
            Abrindo a câmera…
          </div>
        )}
        {failed && (
          <div className="qr-camera__overlay qr-camera__overlay--error" role="alert">
            <AlertIcon width={28} height={28} />
            <p>{MESSAGES[state]}</p>
            {state !== 'insecure' && (
              <Button variant="secondary" size="sm" icon={<RefreshIcon width={16} height={16} />} onClick={() => setAttempt((n) => n + 1)}>
                Tentar de novo
              </Button>
            )}
          </div>
        )}
        {state === 'running' && paused && (
          <div className="qr-camera__overlay qr-camera__overlay--busy" role="status">
            <span className="btn__spinner" aria-hidden="true" />
            Conferindo…
          </div>
        )}
      </div>
    </div>
  );
}
