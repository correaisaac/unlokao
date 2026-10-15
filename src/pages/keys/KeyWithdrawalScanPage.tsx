import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { APP_NAME } from '../../config/brand';
import { IdCardIcon, KeyIcon, QrIcon } from '../../components/icons';
import Button from '../../components/ui/Button';
import { TextField } from '../../components/ui/Fields';
import KeyTag from '../../components/ui/KeyTag';
import { ApiError } from '../../services/apiClient';
import { keyService } from '../../services/keyService';
import { userService } from '../../services/userService';
import { getKeyAction, type KeyRecord } from '../../types/key';
import './KeyRegistrationPage.css';
import './KeyWithdrawalScanPage.css';

type Step = 'chave' | 'usuario';

const UUID_PATTERN = '[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}';

/** Aceita a URL completa do QR (ex: .../registro/<id>) ou só o código, caso o leitor devolva o texto puro. */
function extractId(raw: string, segment: 'registro' | 'usuarios'): string | null {
  const text = raw.trim();
  const match = text.match(new RegExp(`/${segment}/(${UUID_PATTERN})`, 'i'));
  if (match) return match[1];
  return new RegExp(`^${UUID_PATTERN}$`, 'i').test(text) ? text : null;
}

const KEY_STATUS_MESSAGE: Partial<Record<KeyRecord['status'], string>> = {
  in_use: 'Esta chave já está emprestada. Para devolvê-la, leia o QR Code dela de novo — a tela de devolução abre sozinha.',
  unavailable: 'Esta chave está marcada como indisponível. Edite a chave para liberar antes de retirar.',
};

export default function KeyWithdrawalScanPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>('chave');
  const [chave, setChave] = useState<KeyRecord | null>(null);

  const [chaveInput, setChaveInput] = useState('');
  const [chaveError, setChaveError] = useState<string | null>(null);
  const [chaveLoading, setChaveLoading] = useState(false);

  const [usuarioInput, setUsuarioInput] = useState('');
  const [usuarioError, setUsuarioError] = useState<string | null>(null);
  const [usuarioLoading, setUsuarioLoading] = useState(false);

  const reset = () => {
    setStep('chave');
    setChave(null);
    setChaveInput('');
    setUsuarioInput('');
    setChaveError(null);
    setUsuarioError(null);
  };

  const handleChaveSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const id = extractId(chaveInput, 'registro');
    if (!id) {
      setChaveError('Isso não parece um QR Code de chave. Leia o código colado na chave ou na porta da sala.');
      return;
    }
    setChaveError(null);
    setChaveLoading(true);
    try {
      const key = await keyService.getKey(id);
      if (getKeyAction(key.status) !== 'withdraw') {
        setChaveError(KEY_STATUS_MESSAGE[key.status] ?? 'Esta chave não pode ser retirada agora.');
        return;
      }
      setChave(key);
      setStep('usuario');
    } catch (error) {
      setChaveError(
        error instanceof ApiError && error.status === 404
          ? 'Esta chave não existe no sistema. Leia o QR Code de novo ou cadastre a chave antes.'
          : 'Não foi possível confirmar essa chave agora. Tente ler o QR Code de novo.',
      );
    } finally {
      setChaveLoading(false);
      setChaveInput('');
    }
  };

  const handleUsuarioSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!chave) return;
    const id = extractId(usuarioInput, 'usuarios');
    if (!id) {
      setUsuarioError('Isso não parece um QR Code de usuário. Leia o QR Code da carteirinha da pessoa.');
      return;
    }
    setUsuarioError(null);
    setUsuarioLoading(true);
    try {
      const user = await userService.getUser(id);
      navigate(`/registro/${chave.id}?matricula=${encodeURIComponent(user.registration)}`);
    } catch (error) {
      setUsuarioError(
        error instanceof ApiError && error.status === 404
          ? 'Essa pessoa não existe no sistema. Leia o QR Code de novo ou cadastre o usuário antes.'
          : 'Não foi possível identificar essa pessoa agora. Tente ler o QR Code de novo.',
      );
    } finally {
      setUsuarioLoading(false);
      setUsuarioInput('');
    }
  };

  return (
    <main className="reg">
      <section className="tag-card reg__card" aria-labelledby="scan-title">
        <header className="reg__head">
          <span className="reg__badge">
            <QrIcon />
          </span>
          <div>
            <h1 id="scan-title">Retirada de Chave</h1>
            <p>{step === 'chave' ? 'Passo 1 de 2 — leia o QR Code da chave' : 'Passo 2 de 2 — leia o QR Code do usuário'}</p>
          </div>
        </header>

        <div className="reg__body">
          <ol className="scan-steps">
            <li className={step === 'chave' ? 'is-active' : 'is-done'}>
              <KeyIcon width={16} height={16} /> Chave
            </li>
            <li className={step === 'usuario' ? 'is-active' : ''}>
              <IdCardIcon width={16} height={16} /> Usuário
            </li>
          </ol>

          {step === 'chave' && (
            <form className="reg__form" onSubmit={handleChaveSubmit} noValidate>
              <TextField
                label="QR Code da chave"
                name="chave"
                icon={<KeyIcon width={18} height={18} />}
                placeholder="Leia o QR Code colado na chave"
                autoComplete="off"
                autoFocus
                value={chaveInput}
                onChange={(e) => {
                  setChaveInput(e.target.value);
                  setChaveError(null);
                }}
                hint="Aponte o leitor para o QR Code da chave que será retirada."
                error={chaveError ?? undefined}
              />
              <Button type="submit" fullWidth loading={chaveLoading} loadingLabel="Verificando chave...">
                Confirmar leitura
              </Button>
            </form>
          )}

          {step === 'usuario' && chave && (
            <>
              <div className="scan-summary">
                <KeyTag code={chave.code} />
                <div>
                  <strong>{chave.room}</strong>
                  {chave.block && <span className="scan-summary__hint"> · Bloco {chave.block}</span>}
                </div>
              </div>
              <form className="reg__form" onSubmit={handleUsuarioSubmit} noValidate>
                <TextField
                  label="QR Code do usuário"
                  name="usuario"
                  icon={<IdCardIcon width={18} height={18} />}
                  placeholder="Leia o QR Code da carteirinha da pessoa"
                  autoComplete="off"
                  autoFocus
                  value={usuarioInput}
                  onChange={(e) => {
                    setUsuarioInput(e.target.value);
                    setUsuarioError(null);
                  }}
                  hint="Aponte o leitor para o QR Code de identificação da pessoa."
                  error={usuarioError ?? undefined}
                />
                <Button type="submit" fullWidth loading={usuarioLoading} loadingLabel="Verificando usuário...">
                  Confirmar leitura
                </Button>
                <button type="button" className="scan-restart" onClick={reset}>
                  Ler outra chave
                </button>
              </form>
            </>
          )}
        </div>

        <footer className="reg__foot">
          <span>{APP_NAME}</span>
          <Link to="/chaves">Cancelar e voltar</Link>
        </footer>
      </section>
    </main>
  );
}
