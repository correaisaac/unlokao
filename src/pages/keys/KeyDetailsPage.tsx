import { useState, type ChangeEvent, type FormEvent } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { AlertIcon, FlaskIcon, RefreshIcon, TrashIcon } from '../../components/icons';
import Breadcrumb from '../../components/ui/Breadcrumb';
import { Badge } from '../../components/ui/Badge';
import Button, { ButtonLink } from '../../components/ui/Button';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import { Alert, EmptyState, Skeleton } from '../../components/ui/Feedback';
import { SelectField, TextField } from '../../components/ui/Fields';
import { BLOCKS, INSTITUTES } from '../../constants/locations';
import { useKey } from '../../hooks/useKeys';
import { KeyServiceError, keyService } from '../../services/keyService';
import type { KeyFormValues, KeyRecord } from '../../types/key';
import KeyQrPanel from './KeyQrPanel';
import { EMPTY_KEY_FORM, toFormValues, validateKeyForm, type KeyFormErrors } from './keyFormValidation';
import '../../components/layout/AppShell.css';
import '../../components/ui/FormPage.css';
import './KeyDetailsPage.css';

const INSTITUTE_OPTIONS = INSTITUTES.map((name) => ({ value: name, label: name }));
const BLOCK_OPTIONS = BLOCKS.map((block) => ({ value: block, label: `Bloco ${block}` }));
const ROOM_TYPE_OPTIONS = [
  { value: 'room', label: 'Sala' },
  { value: 'laboratory', label: 'Laboratório' },
];

const normalizeCode = (code: string) => code.trim().replace(/^#/, '');

interface KeyFormProps {
  /** `null` no modo de criação. */
  keyRecord: KeyRecord | null;
  flash: string | null;
}

function KeyForm({ keyRecord, flash }: KeyFormProps) {
  const navigate = useNavigate();
  const isNew = keyRecord === null;
  const [values, setValues] = useState<KeyFormValues>(keyRecord ? toFormValues(keyRecord) : EMPTY_KEY_FORM);
  const [errors, setErrors] = useState<KeyFormErrors>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(flash);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const isLab = values.roomType === 'laboratory';
  const codeLabel = keyRecord ? `#${keyRecord.code}` : '';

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
      requestAnimationFrame(() => document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }

    const payload: KeyFormValues = { ...values, code: normalizeCode(values.code) };
    setSaving(true);
    try {
      if (keyRecord) {
        const updated = await keyService.updateKey(keyRecord.id, payload);
        setValues(toFormValues(updated));
        setSavedMessage(`Alterações da chave #${updated.code} salvas.`);
      } else {
        const created = await keyService.createKey(payload);
        navigate(`/chaves/${created.id}`, {
          state: { flash: `Chave #${created.code} cadastrada. O QR Code já está disponível ao lado.` },
        });
      }
    } catch (error) {
      if (error instanceof KeyServiceError && error.code === 'DUPLICATE') {
        setErrors({ code: `Já existe uma chave com o número #${payload.code}. Use outro número.` });
        requestAnimationFrame(() => document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      } else {
        setSaveError('Não foi possível salvar a chave. O que você digitou continua na tela — tente de novo.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!keyRecord) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await keyService.deleteKey(keyRecord.id);
      navigate('/chaves', { state: { notice: `Chave #${keyRecord.code} excluída.` } });
    } catch (error) {
      setDeleteError(
        error instanceof KeyServiceError && error.code === 'IN_USE'
          ? `A chave #${keyRecord.code} está com ${error.holderName ?? 'uma pessoa'}. Registre a devolução antes de excluir.`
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
                placeholder="Ex: 102"
                value={values.code}
                onChange={handleChange}
                error={errors.code}
                required
              />
              <SelectField
                label="Tipo de sala"
                name="roomType"
                options={ROOM_TYPE_OPTIONS}
                value={values.roomType}
                onChange={handleChange}
              />
              <div className="form-grid__full">
                <TextField
                  label="Sala/Laboratório"
                  name="roomName"
                  placeholder="Ex: Laboratório de Redes"
                  value={values.roomName}
                  onChange={handleChange}
                  error={errors.roomName}
                  required
                />
              </div>
              <div className="form-grid__full">
                <SelectField
                  label="Instituto"
                  name="institute"
                  placeholder="Selecione o instituto"
                  options={INSTITUTE_OPTIONS}
                  value={values.institute}
                  onChange={handleChange}
                  error={errors.institute}
                  required
                />
              </div>
              <SelectField
                label="Bloco"
                name="block"
                placeholder="Selecione o bloco"
                options={BLOCK_OPTIONS}
                value={values.block}
                onChange={handleChange}
                error={errors.block}
                required
              />
              <TextField
                label="Prédio / andar"
                name="floor"
                placeholder="Ex: 2º andar"
                value={values.floor}
                onChange={handleChange}
                error={errors.floor}
                required
              />
            </div>
          </section>

          <section className="panel">
            <div className="panel__head">
              <h2>Responsável Técnico</h2>
              <Badge tone="warning" icon={<FlaskIcon width={14} height={14} />}>
                Obrigatório p/ laboratórios
              </Badge>
            </div>
            {!isLab && (
              <p className="panel__note">Este campo só é exigido quando o tipo de sala é Laboratório.</p>
            )}
            <div className="form-grid">
              <TextField
                label="Nome do Responsável"
                name="technicalName"
                autoComplete="off"
                value={values.technicalName}
                onChange={handleChange}
                error={errors.technicalName}
                required={isLab}
                optionalHint={!isLab}
              />
              <TextField
                label="Celular / Contato"
                name="technicalPhone"
                type="tel"
                autoComplete="off"
                placeholder="(00) 00000-0000"
                value={values.technicalPhone}
                onChange={handleChange}
                error={errors.technicalPhone}
                required={isLab}
                optionalHint={!isLab}
              />
            </div>
          </section>
        </div>

        <aside className="details__side">
          <KeyQrPanel keyRecord={keyRecord} />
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
    const notFound = error instanceof KeyServiceError && error.code === 'NOT_FOUND';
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
