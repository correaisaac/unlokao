import { useMemo, useState, type FormEvent, type KeyboardEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AlertIcon, RefreshIcon, SearchIcon, TrashIcon } from '../../components/icons';
import { Badge } from '../../components/ui/Badge';
import Breadcrumb from '../../components/ui/Breadcrumb';
import Button, { ButtonLink } from '../../components/ui/Button';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import { Alert, EmptyState, Skeleton } from '../../components/ui/Feedback';
import { TextField } from '../../components/ui/Fields';
import KeyTag from '../../components/ui/KeyTag';
import { useToast } from '../../components/ui/Toast';
import { useAsyncData } from '../../hooks/useAsyncData';
import { ApiError, toFormErrors } from '../../services/apiClient';
import { accessService } from '../../services/accessService';
import type { KeyGroup, KeyGroupFormValues } from '../../types/access';
import '../../components/ui/FormPage.css';
import './AccessPages.css';

type Errors = Partial<Record<keyof KeyGroupFormValues, string>>;

const API_FIELDS = { nome: 'name', descricao: 'description', chave_ids: 'keyIds' } as const;

const focusFirstInvalid = () =>
  requestAnimationFrame(() => document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());

const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

function toValues(group: KeyGroup | null): KeyGroupFormValues {
  return group
    ? { name: group.name, description: group.description, keyIds: group.keys.map((k) => k.id) }
    : { name: '', description: '', keyIds: [] };
}

function GroupForm({ group: initial }: { group: KeyGroup | null }) {
  const navigate = useNavigate();
  const toast = useToast();
  const [group, setGroup] = useState(initial);
  const isNew = group === null;
  const keys = useAsyncData(() => accessService.listAllKeys(), []);
  const categories = useAsyncData(() => accessService.listCategories(), []);
  const [values, setValues] = useState(() => toValues(initial));
  const [filter, setFilter] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const usedBy = group ? (categories.data ?? []).filter((c) => c.groups.some((g) => g.id === group.id)) : [];

  const visibleKeys = useMemo(() => {
    const wanted = normalize(filter.trim());
    const all = keys.data ?? [];
    return wanted
      ? all.filter((k) => normalize(`${k.code} ${k.room} ${k.block}`).includes(wanted))
      : all;
  }, [keys.data, filter]);

  const update = (patch: Partial<KeyGroupFormValues>) => {
    setValues((v) => ({ ...v, ...patch }));
    setSaveError(null);
  };

  const toggleKey = (id: string, checked: boolean) =>
    update({ keyIds: checked ? [...values.keyIds, id] : values.keyIds.filter((k) => k !== id) });

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fieldErrors: Errors = {};
    if (!values.name.trim()) fieldErrors.name = 'Informe o nome do grupo.';
    setErrors(fieldErrors);
    if (Object.keys(fieldErrors).length > 0) {
      focusFirstInvalid();
      return;
    }

    setSaving(true);
    setSaveError(null);
    try {
      if (group) {
        const saved = await accessService.updateGroup(group.id, values);
        setGroup(saved);
        setValues(toValues(saved));
        toast.success(`Grupo “${saved.name}” salvo com ${saved.keys.length} ${saved.keys.length === 1 ? 'chave' : 'chaves'}.`);
      } else {
        const saved = await accessService.createGroup(values);
        toast.success(`Grupo “${saved.name}” criado. Agora escolha o grupo em um tipo de usuário.`);
        navigate('/acessos');
      }
    } catch (error) {
      const serverErrors = error instanceof ApiError ? toFormErrors(error, API_FIELDS) : {};
      if (Object.keys(serverErrors).length > 0) {
        setErrors(serverErrors);
        focusFirstInvalid();
      } else {
        setSaveError('Não foi possível salvar o grupo. O que você preencheu continua na tela — tente de novo.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!group) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await accessService.deleteGroup(group.id);
      toast.success(`Grupo “${group.name}” apagado.`);
      navigate('/acessos');
    } catch {
      setDeleteError('Não foi possível apagar o grupo agora. Nada foi apagado — tente de novo.');
      setDeleting(false);
    }
  };

  // A busca filtra a lista; Enter nela não deve salvar o grupo sem querer.
  const ignoreEnter = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') e.preventDefault();
  };

  return (
    <div className="page">
      <Breadcrumb
        items={[
          { label: 'Tipos e grupos', to: '/acessos' },
          { label: isNew ? 'Novo grupo de chaves' : `Editar ${group.name}` },
        ]}
      />
      <h1 className="page__title details__title">{isNew ? 'Novo grupo de chaves' : 'Editar grupo de chaves'}</h1>

      {saveError && (
        <div className="details__notice">
          <Alert tone="error">{saveError}</Alert>
        </div>
      )}

      <form className="details__main" onSubmit={handleSubmit} noValidate>
        <section className="panel">
          <h2>Dados do grupo</h2>
          <div className="form-grid">
            <TextField
              label="Nome"
              name="name"
              placeholder="Ex.: Laboratórios"
              value={values.name}
              onChange={(e) => update({ name: e.target.value })}
              error={errors.name}
              maxLength={80}
              required
            />
            <TextField
              label="Descrição"
              name="description"
              placeholder="Ex.: Laboratórios dos blocos B e C"
              value={values.description}
              onChange={(e) => update({ description: e.target.value })}
              error={errors.description}
              maxLength={255}
              optionalHint
            />
          </div>
          {group && (
            <p className="panel__note access-form__note">
              {usedBy.length === 0
                ? 'Nenhum tipo de usuário usa este grupo ainda.'
                : `Usado pelos tipos: ${usedBy.map((c) => c.name).join(', ')}. Mudanças aqui valem na hora para quem tem esses tipos.`}
            </p>
          )}
        </section>

        <section className="panel access-form__stack" aria-labelledby="group-keys-title">
          <div className="panel__head">
            <h2 id="group-keys-title">Chaves do grupo</h2>
            <p className="access-form__count" aria-live="polite">
              {values.keyIds.length === 1 ? '1 chave selecionada' : `${values.keyIds.length} chaves selecionadas`}
            </p>
          </div>

          <TextField
            label="Filtrar chaves"
            hideLabel
            type="search"
            icon={<SearchIcon width={18} height={18} />}
            placeholder="Filtrar por código, sala ou bloco"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            onKeyDown={ignoreEnter}
          />

          {keys.loading && <Skeleton height={160} />}
          {keys.error !== null && (
            <>
              <Alert tone="error">Não foi possível carregar as chaves.</Alert>
              <div>
                <Button variant="secondary" size="sm" icon={<RefreshIcon width={16} height={16} />} onClick={keys.reload}>
                  Tentar novamente
                </Button>
              </div>
            </>
          )}
          {keys.data && visibleKeys.length === 0 && (
            <p className="access-form__count">
              {keys.data.length === 0 ? 'Nenhuma chave cadastrada.' : 'Nenhuma chave com esse filtro.'}
            </p>
          )}
          {visibleKeys.length > 0 && (
            <ul className="check-list" aria-label="Chaves cadastradas">
              {visibleKeys.map((key) => (
                <li key={key.id}>
                  <label>
                    <input
                      type="checkbox"
                      checked={values.keyIds.includes(key.id)}
                      onChange={(e) => toggleKey(key.id, e.target.checked)}
                    />
                    <KeyTag code={key.code} />
                    <span className="check-list__text">
                      <strong>{key.room}</strong>
                      {key.block && <span>Bloco {key.block}</span>}
                    </span>
                    {key.restricted ? <Badge tone="warning">Restrita</Badge> : <Badge>Livre</Badge>}
                  </label>
                </li>
              ))}
            </ul>
          )}
          <p className="access-form__count">
            O grupo só faz diferença nas chaves <strong>restritas</strong>: as livres qualquer pessoa já pode retirar.
          </p>
          {errors.keyIds && <p className="ui-field__error">{errors.keyIds}</p>}
        </section>

        <div className="details__actions">
          {group ? (
            <Button
              variant="danger"
              icon={<TrashIcon width={18} height={18} />}
              onClick={() => {
                setDeleteError(null);
                setConfirmingDelete(true);
              }}
              disabled={saving}
            >
              Apagar grupo
            </Button>
          ) : (
            <span />
          )}
          <div className="details__actions-main">
            <Button variant="secondary" onClick={() => navigate('/acessos')} disabled={saving}>
              Cancelar
            </Button>
            <Button type="submit" loading={saving} loadingLabel="Salvando...">
              {isNew ? 'Criar grupo' : 'Salvar alterações'}
            </Button>
          </div>
        </div>
      </form>

      <ConfirmDialog
        open={confirmingDelete}
        title={`Apagar o grupo “${group?.name ?? ''}”?`}
        description={
          usedBy.length > 0
            ? `Os tipos ${usedBy.map((c) => c.name).join(', ')} perdem o acesso às chaves deste grupo. As chaves não são apagadas.`
            : 'Nenhum tipo usa este grupo. As chaves não são apagadas.'
        }
        confirmLabel="Apagar grupo"
        loadingLabel="Apagando..."
        loading={deleting}
        error={deleteError}
        onConfirm={() => void handleDelete()}
        onCancel={() => setConfirmingDelete(false)}
      />
    </div>
  );
}

export default function GroupFormPage() {
  const { id } = useParams();
  const { data, error, loading, reload } = useAsyncData(
    () => (id ? accessService.getGroup(id) : Promise.resolve(null)),
    [id],
  );

  if (id && loading) {
    return (
      <div className="page" aria-busy="true">
        <p className="sr-only" role="status">
          Carregando o grupo de chaves…
        </p>
        <Skeleton width={260} height={16} />
        <div className="details__skeleton-gap" />
        <Skeleton height={300} />
      </div>
    );
  }

  if (id && (error !== null || !data)) {
    const notFound = error instanceof ApiError && error.status === 404;
    return (
      <div className="page">
        <EmptyState
          tone="error"
          icon={<AlertIcon />}
          title={notFound ? 'Grupo não encontrado' : 'Não foi possível carregar o grupo'}
          description={
            notFound
              ? 'Esse grupo foi apagado ou o endereço está errado.'
              : 'Os dados não chegaram do servidor. Confira a conexão e tente de novo.'
          }
        >
          {!notFound && (
            <Button icon={<RefreshIcon width={18} height={18} />} onClick={reload}>
              Tentar novamente
            </Button>
          )}
          <ButtonLink to="/acessos" variant="secondary">
            Voltar para tipos e grupos
          </ButtonLink>
        </EmptyState>
      </div>
    );
  }

  return <GroupForm key={data?.id ?? 'novo'} group={data ?? null} />;
}
