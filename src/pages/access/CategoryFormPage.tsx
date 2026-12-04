import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertIcon, RefreshIcon, TrashIcon } from '../../components/icons';
import Breadcrumb from '../../components/ui/Breadcrumb';
import Button, { ButtonLink } from '../../components/ui/Button';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import { Alert, EmptyState, Skeleton } from '../../components/ui/Feedback';
import { TextField } from '../../components/ui/Fields';
import { useToast } from '../../components/ui/Toast';
import { useAsyncData } from '../../hooks/useAsyncData';
import { ApiError, toFormErrors } from '../../services/apiClient';
import { accessService } from '../../services/accessService';
import type { UserCategory, UserCategoryFormValues } from '../../types/access';
import '../../components/ui/FormPage.css';
import './AccessPages.css';

type Errors = Partial<Record<keyof UserCategoryFormValues, string>>;

const API_FIELDS = { nome: 'name', descricao: 'description', grupo_ids: 'groupIds' } as const;

const focusFirstInvalid = () =>
  requestAnimationFrame(() => document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());

function toValues(category: UserCategory | null): UserCategoryFormValues {
  return category
    ? {
        name: category.name,
        description: category.description,
        fullAccess: category.fullAccess,
        groupIds: category.groups.map((g) => g.id),
      }
    : { name: '', description: '', fullAccess: false, groupIds: [] };
}

function CategoryForm({ category: initial }: { category: UserCategory | null }) {
  const navigate = useNavigate();
  const toast = useToast();
  const [category, setCategory] = useState(initial);
  const isNew = category === null;
  const groups = useAsyncData(() => accessService.listGroups(), []);
  const [values, setValues] = useState(() => toValues(initial));
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const update = (patch: Partial<UserCategoryFormValues>) => {
    setValues((v) => ({ ...v, ...patch }));
    setSaveError(null);
  };

  const toggleGroup = (id: string, checked: boolean) =>
    update({ groupIds: checked ? [...values.groupIds, id] : values.groupIds.filter((g) => g !== id) });

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fieldErrors: Errors = {};
    if (!values.name.trim()) fieldErrors.name = 'Informe o nome do tipo.';
    setErrors(fieldErrors);
    if (Object.keys(fieldErrors).length > 0) {
      focusFirstInvalid();
      return;
    }

    setSaving(true);
    setSaveError(null);
    try {
      if (category) {
        const saved = await accessService.updateCategory(category.id, values);
        setCategory(saved);
        setValues(toValues(saved));
        toast.success(`Tipo “${saved.name}” salvo.`);
      } else {
        const saved = await accessService.createCategory(values);
        toast.success(`Tipo “${saved.name}” criado. Escolha o tipo no cadastro de cada pessoa.`);
        navigate('/acessos');
      }
    } catch (error) {
      const serverErrors = error instanceof ApiError ? toFormErrors(error, API_FIELDS) : {};
      if (Object.keys(serverErrors).length > 0) {
        setErrors(serverErrors);
        focusFirstInvalid();
      } else {
        setSaveError('Não foi possível salvar o tipo. O que você preencheu continua na tela — tente de novo.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!category) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await accessService.deleteCategory(category.id);
      toast.success(`Tipo “${category.name}” apagado.`);
      navigate('/acessos');
    } catch {
      setDeleteError('Não foi possível apagar o tipo agora. Nada foi apagado — tente de novo.');
      setDeleting(false);
    }
  };

  return (
    <div className="page">
      <Breadcrumb
        items={[
          { label: 'Tipos e grupos', to: '/acessos' },
          { label: isNew ? 'Novo tipo de usuário' : `Editar ${category.name}` },
        ]}
      />
      <h1 className="page__title details__title">{isNew ? 'Novo tipo de usuário' : 'Editar tipo de usuário'}</h1>

      {saveError && (
        <div className="details__notice">
          <Alert tone="error">{saveError}</Alert>
        </div>
      )}

      <form className="details__main" onSubmit={handleSubmit} noValidate>
        <section className="panel">
          <h2>Dados do tipo</h2>
          <div className="form-grid">
            <TextField
              label="Nome"
              name="name"
              placeholder="Ex.: Zelador"
              value={values.name}
              onChange={(e) => update({ name: e.target.value })}
              error={errors.name}
              maxLength={80}
              required
            />
            <TextField
              label="Descrição"
              name="description"
              placeholder="Ex.: Equipe de limpeza"
              value={values.description}
              onChange={(e) => update({ description: e.target.value })}
              error={errors.description}
              maxLength={255}
              optionalHint
            />
          </div>
          {category && (
            <p className="panel__note access-form__note">
              {category.userCount === 1 ? '1 pessoa tem' : `${category.userCount} pessoas têm`} este tipo. Mudanças aqui
              valem na hora para {category.userCount === 1 ? 'ela' : 'todas'}.
            </p>
          )}
        </section>

        <section className="panel access-form__stack">
          <fieldset className="choice-list">
            <legend>Quais chaves restritas pode retirar</legend>
            <label className="choice">
              <input
                type="radio"
                name="fullAccess"
                checked={values.fullAccess}
                onChange={() => update({ fullAccess: true })}
              />
              <span className="choice__text">
                <strong>Todas as chaves</strong>
                <span>Acesso garantido a qualquer chave, inclusive as restritas (ex.: zeladoria, segurança).</span>
              </span>
            </label>
            <label className="choice">
              <input
                type="radio"
                name="fullAccess"
                checked={!values.fullAccess}
                onChange={() => update({ fullAccess: false })}
              />
              <span className="choice__text">
                <strong>Só as chaves dos grupos escolhidos</strong>
                <span>Ex.: Monitor de laboratório → grupo “Laboratórios”. Mudar o grupo muda o acesso de todos do tipo.</span>
              </span>
            </label>
          </fieldset>

          {!values.fullAccess && (
            <fieldset className="choice-list">
              <legend>Grupos de chaves</legend>
              {groups.loading && <Skeleton height={80} />}
              {groups.error !== null && (
                <>
                  <Alert tone="error">Não foi possível carregar os grupos de chaves.</Alert>
                  <div>
                    <Button variant="secondary" size="sm" icon={<RefreshIcon width={16} height={16} />} onClick={groups.reload}>
                      Tentar novamente
                    </Button>
                  </div>
                </>
              )}
              {groups.data?.length === 0 && (
                <p className="access-form__count">
                  Nenhum grupo criado ainda. <Link to="/acessos/grupos/novo">Criar um grupo de chaves</Link> e depois volte
                  aqui.
                </p>
              )}
              {groups.data && groups.data.length > 0 && (
                <ul className="check-list">
                  {groups.data.map((group) => (
                    <li key={group.id}>
                      <label>
                        <input
                          type="checkbox"
                          checked={values.groupIds.includes(group.id)}
                          onChange={(e) => toggleGroup(group.id, e.target.checked)}
                        />
                        <span className="check-list__text">
                          <strong>{group.name}</strong>
                          <span>
                            {group.keys.length === 0
                              ? 'Sem chaves'
                              : group.keys.map((k) => `#${k.code}`).join(', ')}
                          </span>
                        </span>
                      </label>
                    </li>
                  ))}
                </ul>
              )}
              {errors.groupIds && <p className="ui-field__error">{errors.groupIds}</p>}
            </fieldset>
          )}
        </section>

        <div className="details__actions">
          {category ? (
            <Button
              variant="danger"
              icon={<TrashIcon width={18} height={18} />}
              onClick={() => {
                setDeleteError(null);
                setConfirmingDelete(true);
              }}
              disabled={saving}
            >
              Apagar tipo
            </Button>
          ) : (
            <span />
          )}
          <div className="details__actions-main">
            <Button variant="secondary" onClick={() => navigate('/acessos')} disabled={saving}>
              Cancelar
            </Button>
            <Button type="submit" loading={saving} loadingLabel="Salvando...">
              {isNew ? 'Criar tipo' : 'Salvar alterações'}
            </Button>
          </div>
        </div>
      </form>

      <ConfirmDialog
        open={confirmingDelete}
        title={`Apagar o tipo “${category?.name ?? ''}”?`}
        description={
          category && category.userCount > 0
            ? `${category.userCount === 1 ? 'Uma pessoa tem' : `${category.userCount} pessoas têm`} este tipo e vai ficar sem tipo — perdendo o acesso às chaves que vinha dele. As autorizações feitas chave a chave continuam.`
            : 'Ninguém tem este tipo. Os grupos de chaves não são apagados.'
        }
        confirmLabel="Apagar tipo"
        loadingLabel="Apagando..."
        loading={deleting}
        error={deleteError}
        onConfirm={() => void handleDelete()}
        onCancel={() => setConfirmingDelete(false)}
      />
    </div>
  );
}

export default function CategoryFormPage() {
  const { id } = useParams();
  const { data, error, loading, reload } = useAsyncData(
    () => (id ? accessService.getCategory(id) : Promise.resolve(null)),
    [id],
  );

  if (id && loading) {
    return (
      <div className="page" aria-busy="true">
        <p className="sr-only" role="status">
          Carregando o tipo de usuário…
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
          title={notFound ? 'Tipo não encontrado' : 'Não foi possível carregar o tipo'}
          description={
            notFound
              ? 'Esse tipo foi apagado ou o endereço está errado.'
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

  return <CategoryForm key={data?.id ?? 'novo'} category={data ?? null} />;
}
