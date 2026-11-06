import { useState, type ChangeEvent, type FormEvent } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { AlertIcon, RefreshIcon, TrashIcon } from '../../components/icons';
import Breadcrumb from '../../components/ui/Breadcrumb';
import { StatusBadge } from '../../components/ui/Badge';
import Button, { ButtonLink } from '../../components/ui/Button';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import { Alert, EmptyState, Skeleton } from '../../components/ui/Feedback';
import { SelectField, TextField } from '../../components/ui/Fields';
import { useKey } from '../../hooks/useKeys';
import { ApiError, toFormErrors } from '../../services/apiClient';
import { keyService } from '../../services/keyService';
import type { KeyFormValues, KeyRecord } from '../../types/key';
import KeyAccessPanel from './KeyAccessPanel';
import KeyQrPanel from './KeyQrPanel';
import {
  EMPTY_KEY_FORM,
  KEY_API_FIELDS,
  toFormValues,
  validateKeyForm,
  type KeyFormErrors,
} from './keyFormValidation';
import '../../components/layout/AppShell.css';
import '../../components/ui/FormPage.css';

const STATUS_OPTIONS = [
  { value: 'available', label: 'Disponível' },
  { value: 'unavailable', label: 'Indisponível' },
];

const normalizeCode = (code: string) => code.trim().replace(/^#/, '');

const focusFirstInvalid = () =>
  requestAnimationFrame(() => document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());

interface KeyFormProps {
  /** `null` no modo de criação. */
  keyRecord: KeyRecord | null;
  flash: string | null;
}

function KeyForm({ keyRecord, flash }: KeyFormProps) {
  const navigate = useNavigate();
  const isNew = keyRecord === null;
  const [current, setCurrent] = useState<KeyRecord | null>(keyRecord);
  const [values, setValues] = useState<KeyFormValues>(keyRecord ? toFormValues(keyRecord) : EMPTY_KEY_FORM);
  const [errors, setErrors] = useState<KeyFormErrors>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(flash);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const isBorrowed = current?.status === 'in_use';
  const codeLabel = current ? `#${current.code}` : '';

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    setSavedMessage(null);
    setSaveError(null);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fieldErrors = validateKeyForm(values);
    setErrors(fieldErrors);
    setSaveError(null);
    setSavedMessage(null);
    if (Object.keys(fieldErrors).length > 0) {
      focusFirstInvalid();
      return;
    }

    const payload: KeyFormValues = {
      ...values,
      code: normalizeCode(values.code),
      room: values.room.trim(),
      block: values.block.trim(),
      description: values.description.trim(),
    };
    setSaving(true);
    try {
      if (current) {
        const updated = await keyService.updateKey(current, payload);
        setCurrent(updated);
        setValues(toFormValues(updated));
        setSavedMessage(`Alterações da chave #${updated.code} salvas.`);
      } else {
        const created = await keyService.createKey(payload);
        navigate(`/chaves/${created.id}`, {
          state: { flash: `Chave #${created.code} cadastrada. O QR Code já está disponível ao lado.` },
        });
      }
    } catch (error) {
      const serverErrors = error instanceof ApiError ? toFormErrors(error, KEY_API_FIELDS) : {};
      if (Object.keys(serverErrors).length > 0) {
        setErrors(serverErrors);
        focusFirstInvalid();
      } else {
        setSaveError('Não foi possível salvar a chave. O que você digitou continua na tela — tente de novo.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!current) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await keyService.deleteKey(current.id);
      navigate('/chaves', { state: { notice: `Chave #${current.code} excluída.` } });
    } catch (error) {
      setDeleteError(
        error instanceof ApiError && error.status === 409
          ? `A chave #${current.code} está emprestada. Registre a devolução antes de excluir.`
          : 'Não foi possível excluir a chave agora. Nada foi apagado — tente de novo.',
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="page">
      <Breadcrumb
        items={[
          { label: 'Listagem de Chaves', to: '/chaves' },
          { label: isNew ? 'Nova Chave' : `Editar Chave ${codeLabel}` },
        ]}
      />
      <h1 className="page__title details__title">
        {isNew ? 'Nova Chave' : 'Gerenciamento de Informações da Chave'}
      </h1>

      {savedMessage && (
        <div className="details__notice">
          <Alert tone="success">{savedMessage}</Alert>
        </div>
      )}
      {saveError && (
        <div className="details__notice">
          <Alert tone="error">{saveError}</Alert>
        </div>
      )}

      <form className="details__grid" onSubmit={handleSubmit} noValidate>
        <div className="details__main">
          <section className="panel">
            <h2>Dados Gerais</h2>
            <div className="form-grid">
              <TextField
                label="Número da Chave"
                name="code"
                placeholder="Ex: LAB-101"
                value={values.code}
                onChange={handleChange}
                error={errors.code}
                required
              />
              <TextField
                label="Bloco"
                name="block"
                placeholder="Ex: A"
                value={values.block}
                onChange={handleChange}
                error={errors.block}
                optionalHint
              />
              <div className="form-grid__full">
                <TextField
                  label="Sala/Laboratório"
                  name="room"
                  placeholder="Ex: Laboratório de Redes"
                  value={values.room}
                  onChange={handleChange}
                  error={errors.room}
                  required
                />
              </div>
              <div className="form-grid__full">
                <TextField
                  label="Descrição"
                  name="description"
                  placeholder="Ex: Chave reserva na portaria"
                  value={values.description}
                  onChange={handleChange}
                  error={errors.description}
                  optionalHint
                />
              </div>
            </div>
          </section>

          {current && (
            <section className="panel">
              <h2>Situação</h2>
              {isBorrowed ? (
                <div className="status-note">
                  <StatusBadge status="in_use" />
                  <p>
                    Esta chave está emprestada. O status só volta a Disponível quando a devolução é registrada no
                    Registro de Chave.
                  </p>
                </div>
              ) : (
                <div className="form-grid">
                  <SelectField
                    label="Status"
                    name="status"
                    options={STATUS_OPTIONS}
                    value={values.status}
                    onChange={handleChange}
                    error={errors.status}
                    hint="Use Indisponível para chaves fora de circulação, como em manutenção."
                  />
                </div>
              )}
            </section>
          )}

          {current && <KeyAccessPanel keyRecord={current} />}
        </div>

        <aside className="details__side">
          <KeyQrPanel keyRecord={current} />
        </aside>

        <div className="details__actions">
          {isNew ? (
            <span />
          ) : (
            <Button
              variant="danger"
              icon={<TrashIcon width={18} height={18} />}
              onClick={() => {
                setDeleteError(null);
                setConfirmingDelete(true);
              }}
            >
              Excluir Registro
            </Button>
          )}
          <div className="details__actions-main">
            <Button variant="secondary" onClick={() => navigate('/chaves')}>
              Cancelar
            </Button>
            <Button type="submit" loading={saving} loadingLabel="Salvando...">
              {isNew ? 'Cadastrar Chave' : 'Salvar Alterações'}
            </Button>
          </div>
        </div>
      </form>

      <ConfirmDialog
        open={confirmingDelete}
        title={`Excluir a chave ${codeLabel}?`}
        description="O registro e o QR Code desta chave deixam de existir, e as etiquetas já impressas param de funcionar. Não dá para desfazer."
        confirmLabel="Excluir registro"
        loadingLabel="Excluindo..."
        loading={deleting}
        error={deleteError}
        onConfirm={handleDelete}
        onCancel={() => setConfirmingDelete(false)}
      />
    </div>
  );
}

export default function KeyDetailsPage() {
  const { id } = useParams();
  const location = useLocation();
  const { data: keyRecord, error, loading, reload } = useKey(id);
  const flash = (location.state as { flash?: string } | null)?.flash ?? null;

  if (id && loading) {
    return (
      <div className="page" aria-busy="true">
        <p className="sr-only" role="status">
          Carregando dados da chave…
        </p>
        <Skeleton width={260} height={16} />
        <div className="details__skeleton-gap" />
        <Skeleton width={420} height={30} />
        <div className="details__skeleton-gap" />
        <div className="details__grid">
          <Skeleton height={360} />
          <Skeleton height={360} />
        </div>
      </div>
    );
  }

  if (id && (error !== null || !keyRecord)) {
    const notFound = error instanceof ApiError && error.status === 404;
    return (
      <div className="page">
        <EmptyState
          tone="error"
          icon={<AlertIcon />}
          title={notFound ? 'Chave não encontrada' : 'Não foi possível carregar a chave'}
          description={
            notFound
              ? 'Essa chave não existe mais ou o endereço está errado. Volte para a listagem e procure pelo número ou pela sala.'
              : 'Os dados da chave não chegaram do servidor. Confira a conexão da guarita e tente de novo.'
          }
        >
          {!notFound && (
            <Button icon={<RefreshIcon width={18} height={18} />} onClick={reload}>
              Tentar novamente
            </Button>
          )}
          <ButtonLink to="/chaves" variant="secondary">
            Voltar para a listagem
          </ButtonLink>
        </EmptyState>
      </div>
    );
  }

  return <KeyForm key={keyRecord?.id ?? 'new'} keyRecord={keyRecord ?? null} flash={flash} />;
}
