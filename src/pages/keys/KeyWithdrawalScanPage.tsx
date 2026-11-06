import { useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { APP_NAME } from '../../config/brand';
import { IdCardIcon, KeyIcon, QrIcon, XIcon } from '../../components/icons';
import Button from '../../components/ui/Button';
import { TextField } from '../../components/ui/Fields';
import KeyTag from '../../components/ui/KeyTag';
import QrCameraScanner from '../../components/ui/QrCameraScanner';
import { ApiError } from '../../services/apiClient';
import { keyService } from '../../services/keyService';
import { userService } from '../../services/userService';
import type { KeyRecord } from '../../types/key';
import { MAX_KEYS_PER_WITHDRAWAL } from '../../types/loan';
import './KeyRegistrationPage.css';
import './KeyWithdrawalScanPage.css';

type Step = 'chave' | 'usuario';

const UUID_PATTERN = '[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}';

/**
 * Aceita a URL completa do QR (ex: .../registro/<id>, de qualquer endereço em que a etiqueta foi
 * gerada) ou só o id, caso o leitor devolva o texto puro.
 */
function extractId(raw: string, segment: 'registro' | 'usuarios'): string | null {
  const text = raw.trim();
  const match = text.match(new RegExp(`/${segment}/(${UUID_PATTERN})`, 'i'));
  if (match) return match[1];
  return new RegExp(`^${UUID_PATTERN}$`, 'i').test(text) ? text : null;
}

/** Leu o QR de uma pessoa no lugar do da chave (ou vice-versa)? Ajuda a dar uma mensagem certeira. */
function isQrOf(raw: string, segment: 'registro' | 'usuarios'): boolean {
  return new RegExp(`/${segment}/${UUID_PATTERN}`, 'i').test(raw);
}

/**
 * Leitor de QR Code da guarita (admin ou guarda).
 *
 * 1. Lê o QR de cada chave. Disponível → entra na lista da retirada; emprestada (lida primeiro) → segue para a devolução.
 * 2. Lê o QR da carteirinha (ou digita a matrícula) de quem retira ou devolve → abre a confirmação.
 *
 * Funciona com a câmera do aparelho ou com um leitor USB, que "digita" o conteúdo do QR no campo de texto.
 */
export default function KeyWithdrawalScanPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>('chave');
  const [chaves, setChaves] = useState<KeyRecord[]>([]);

  const [chaveInput, setChaveInput] = useState('');
  const [chaveError, setChaveError] = useState<string | null>(null);
  const [chaveLoading, setChaveLoading] = useState(false);

  const [usuarioInput, setUsuarioInput] = useState('');
  const [usuarioError, setUsuarioError] = useState<string | null>(null);
  const [usuarioLoading, setUsuarioLoading] = useState(false);

  // Câmera e campo de texto podem disparar quase juntos: só uma leitura é conferida por vez.
  const busy = useRef(false);

  const backToKeys = () => {
    setStep('chave');
    // Chave emprestada (devolução) não fica na lista da retirada.
    setChaves((current) => current.filter((key) => key.status === 'available'));
    setUsuarioInput('');
    setUsuarioError(null);
  };

  const removeKey = (id: string) => {
    setChaves((current) => current.filter((key) => key.id !== id));
    setChaveError(null);
  };

  const openRegistration = (registration: string) => {
    const [first, ...rest] = chaves;
    const others = rest.length > 0 ? `&chaves=${rest.map((key) => key.id).join(',')}` : '';
    navigate(`/registro/${first.id}?matricula=${encodeURIComponent(registration)}${others}`);
  };

  const readKey = async (raw: string) => {
    if (busy.current) return;
    // Com chaves na lista, ler a carteirinha já encerra este passo.
    if (chaves.length > 0 && isQrOf(raw, 'usuarios')) {
      setStep('usuario');
      void readUser(raw);
      return;
    }
    const id = extractId(raw, 'registro');
    if (!id) {
      setChaveError(
        isQrOf(raw, 'usuarios')
          ? 'Esse é o QR Code de uma pessoa. Primeiro leia o QR Code da chave.'
          : `Isso não parece um QR Code de chave (lido: "${raw.trim().slice(0, 80)}"). Leia o código colado na chave ou na porta da sala.`,
      );
      return;
    }
    const listed = chaves.find((key) => key.id === id);
    if (listed) {
      setChaveInput('');
      setChaveError(`A chave #${listed.code} já está na lista.`);
      return;
    }
    if (chaves.length >= MAX_KEYS_PER_WITHDRAWAL) {
      setChaveError(`Dá para retirar até ${MAX_KEYS_PER_WITHDRAWAL} chaves de uma vez. Continue e faça outra retirada depois.`);
      return;
    }
    busy.current = true;
    setChaveError(null);
    setChaveLoading(true);
    try {
      const key = await keyService.getKey(id);
      if (key.status === 'in_use' && chaves.length > 0) {
        setChaveError(`A chave #${key.code} está emprestada. Conclua esta retirada antes de registrar a devolução.`);
        return;
      }
      if (key.status === 'unavailable') {
        setChaveError(`A chave #${key.code} está marcada como indisponível e não pode ser retirada agora.`);
        return;
      }
      setChaves((current) => [...current, key]);
      // Emprestada: é uma devolução, de uma chave só. Também passa pelo QR Code da pessoa, para
      // registrar exatamente quem está devolvendo (pode ser diferente de quem retirou).
      if (key.status === 'in_use') setStep('usuario');
    } catch (error) {
      setChaveError(
        error instanceof ApiError && error.status === 404
          ? 'Esta chave não existe no sistema. Leia o QR Code de novo ou peça para um administrador cadastrá-la.'
          : 'Não foi possível confirmar essa chave agora. Tente ler o QR Code de novo.',
      );
    } finally {
      busy.current = false;
      setChaveLoading(false);
      setChaveInput('');
    }
  };

  const readUser = async (raw: string) => {
    if (chaves.length === 0 || busy.current) return;
    const text = raw.trim();
    if (!text) {
      setUsuarioError('Leia o QR Code da carteirinha ou digite a matrícula.');
      return;
    }
    if (isQrOf(text, 'registro')) {
      setUsuarioError('Esse é o QR Code de uma chave. Agora leia o QR Code da carteirinha da pessoa.');
      return;
    }

    const id = extractId(text, 'usuarios');
    if (!id) {
      // Não é QR de carteirinha: trata como matrícula digitada; a confirmação busca a pessoa.
      openRegistration(text);
      return;
    }

    busy.current = true;
    setUsuarioError(null);
    setUsuarioLoading(true);
    try {
      const user = await userService.getUser(id);
      openRegistration(user.registration);
    } catch (error) {
      setUsuarioError(
        error instanceof ApiError && error.status === 404
          ? 'Essa pessoa não existe no sistema (ou foi desativada). Peça para um administrador conferir o cadastro.'
          : 'Não foi possível identificar essa pessoa agora. Tente ler o QR Code de novo.',
      );
    } finally {
      busy.current = false;
      setUsuarioLoading(false);
      setUsuarioInput('');
    }
  };

  const submit = (read: (raw: string) => Promise<void>, value: string) => (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void read(value);
  };

  const keyList = (
    <ul className="reg__keys scan-keys" aria-label="Chaves desta retirada">
      {chaves.map((key) => (
        <li key={key.id}>
          <KeyTag code={key.code} />
          <span className="reg__keys-room">
            {key.room}
            {key.block && <small> · Bloco {key.block}</small>}
          </span>
          {step === 'chave' && (
            <button
              type="button"
              className="reg__keys-remove"
              aria-label={`Tirar a chave #${key.code} da lista`}
              title="Tirar da lista"
              onClick={() => removeKey(key.id)}
            >
              <XIcon width={16} height={16} />
            </button>
          )}
        </li>
      ))}
    </ul>
  );

  return (
    <main className="reg">
      <section className="tag-card reg__card" aria-labelledby="scan-title">
        <header className="reg__head">
          <span className="reg__badge">
            <QrIcon />
          </span>
          <div>
            <h1 id="scan-title">Leitor de QR Code</h1>
            <p>
              {step === 'chave'
                ? 'Passo 1 de 2 — leia o QR Code de cada chave'
                : 'Passo 2 de 2 — leia o QR Code da carteirinha'}
            </p>
          </div>
        </header>

        <div className="reg__body">
          <ol className="scan-steps">
            <li className={step === 'chave' ? 'is-active' : 'is-done'}>
              <KeyIcon width={16} height={16} /> Chave
            </li>
            <li className={step === 'usuario' ? 'is-active' : ''}>
              <IdCardIcon width={16} height={16} /> Pessoa
            </li>
          </ol>

          {chaves.length > 0 && keyList}

          {/*
            Uma única câmera para os dois passos: trocar de componente ao mudar de passo faria o
            navegador encerrar e reabrir o fluxo de vídeo, e em alguns aparelhos a câmera trava
            (tela escura) nessa troca. Só o que ela lê muda, via `onScan`.
          */}
          <QrCameraScanner
            label={step === 'chave' ? 'Câmera para ler o QR Code da chave' : 'Câmera para ler o QR Code da carteirinha'}
            paused={step === 'chave' ? chaveLoading : usuarioLoading}
            onScan={(text) => void (step === 'chave' ? readKey(text) : readUser(text))}
          />

          {step === 'chave' && (
            <form className="reg__form" onSubmit={submit(readKey, chaveInput)} noValidate>
              <TextField
                label="Ou use o leitor USB / cole o código"
                name="chave"
                icon={<KeyIcon width={18} height={18} />}
                placeholder="QR Code da chave"
                autoComplete="off"
                value={chaveInput}
                onChange={(e) => {
                  setChaveInput(e.target.value);
                  setChaveError(null);
                }}
                hint={
                  chaves.length > 0
                    ? 'Leia as outras chaves ou continue. A carteirinha também leva para o próximo passo.'
                    : 'Leia uma ou mais chaves disponíveis. Chave emprestada segue para a devolução.'
                }
                error={chaveError ?? undefined}
              />
              <Button
                type="submit"
                variant={chaves.length > 0 ? 'secondary' : 'primary'}
                fullWidth
                loading={chaveLoading}
                loadingLabel="Verificando chave..."
              >
                Confirmar leitura
              </Button>
              {chaves.length > 0 && (
                <Button fullWidth onClick={() => setStep('usuario')} disabled={chaveLoading}>
                  Continuar com {chaves.length === 1 ? '1 chave' : `${chaves.length} chaves`}
                </Button>
              )}
            </form>
          )}

          {step === 'usuario' && chaves.length > 0 && (
            <form className="reg__form" onSubmit={submit(readUser, usuarioInput)} noValidate>
              <TextField
                label="Ou digite a matrícula / use o leitor USB"
                name="usuario"
                icon={<IdCardIcon width={18} height={18} />}
                placeholder="Matrícula ou QR Code da carteirinha"
                autoComplete="off"
                value={usuarioInput}
                onChange={(e) => {
                  setUsuarioInput(e.target.value);
                  setUsuarioError(null);
                }}
                hint="A pessoa mostra a carteirinha no celular (Minha carteirinha) ou impressa."
                error={usuarioError ?? undefined}
              />
              <Button type="submit" fullWidth loading={usuarioLoading} loadingLabel="Verificando pessoa...">
                Continuar
              </Button>
              <button type="button" className="scan-restart" onClick={backToKeys}>
                Voltar e mudar as chaves
              </button>
            </form>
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
