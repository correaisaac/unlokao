import { useEffect, useState, type ChangeEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertIcon,
  HistoryIcon,
  PencilIcon,
  PlusIcon,
  RefreshIcon,
  SearchIcon,
  SearchXIcon,
  TrashIcon,
  UsersIcon,
} from '../../components/icons';
import { UserTypeBadge } from '../../components/ui/Badge';
import Button, { ButtonLink } from '../../components/ui/Button';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import { Avatar, EmptyState, Skeleton } from '../../components/ui/Feedback';
import { SelectField, TextField } from '../../components/ui/Fields';
import Pagination from '../../components/ui/Pagination';
import { useToast } from '../../components/ui/Toast';
import { useAsyncData } from '../../hooks/useAsyncData';
import { useDebouncedSearch } from '../../hooks/useDebouncedSearch';
import { useUserList } from '../../hooks/useUsers';
import { accessService } from '../../services/accessService';
import { ApiError } from '../../services/apiClient';
import { OpenLoanError, userService } from '../../services/userService';
import { USER_TYPE_LABEL, type UserListFilters, type UserRecord, type UserType } from '../../types/user';
import '../../components/layout/AppShell.css';
import '../../components/ui/DataTable.css';

const PAGE_SIZE = 8;

const EMPTY_FILTERS: UserListFilters = { search: '', type: '', page: 1, pageSize: PAGE_SIZE };

const TYPE_OPTIONS = (Object.keys(USER_TYPE_LABEL) as UserType[]).map((type) => ({
  value: type,
  label: USER_TYPE_LABEL[type],
}));

function TableSkeleton() {
  return (
    <>
      {Array.from({ length: 6 }, (_, row) => (
        <tr key={row} aria-hidden="true">
          <td>
            <div className="cell-holder">
              <Skeleton width={32} height={32} />
              <Skeleton width={160} />
            </div>
          </td>
          <td><Skeleton width={80} height={22} /></td>
          <td><Skeleton width={90} /></td>
          <td><Skeleton width={120} /></td>
          <td><Skeleton width={72} height={28} /></td>
        </tr>
      ))}
    </>
  );
}

function deleteBlockedMessage(user: UserRecord, keyCodes: string[]) {
  if (keyCodes.length === 0) return `${user.name} ainda está com uma chave. Registre a devolução antes de excluir o cadastro.`;
  const keys = keyCodes.map((code) => `#${code}`).join(', ');
  return `${user.name} está com ${keyCodes.length > 1 ? 'as chaves' : 'a chave'} ${keys} e ainda não devolveu. Registre a devolução antes de excluir o cadastro.`;
}

export default function UsersListPage() {
  const [filters, setFilters] = useState<UserListFilters>(EMPTY_FILTERS);
  const search = useDebouncedSearch((value) => setFilters((f) => ({ ...f, search: value, page: 1 })));
  const { data, error, loading, reload } = useUserList(filters);
  const toast = useToast();
  // Nome do tipo de usuário de cada linha (a API devolve só o id).
  const categories = useAsyncData(() => accessService.listCategories(), []);
  const categoryName = new Map((categories.data ?? []).map((c) => [c.id, c.name]));

  const [toDelete, setToDelete] = useState<UserRecord | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleteBlocked, setDeleteBlocked] = useState(false);

  const hasActiveFilters = !!(filters.search || filters.type);
  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  // Depois de excluir o último item de uma página, volta para a página anterior.
  useEffect(() => {
    if (!loading && data && data.items.length === 0 && data.total > 0 && filters.page > 1) {
      setFilters((f) => ({ ...f, page: f.page - 1 }));
    }
  }, [loading, data, filters.page]);

  const clearFilters = () => {
    search.reset();
    setFilters(EMPTY_FILTERS);
  };

  const openDelete = (user: UserRecord) => {
    setDeleteError(null);
    setDeleteBlocked(false);
    setToDelete(user);
  };

  const handleDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await userService.deleteUser(toDelete.id);
      toast.success(`Cadastro de ${toDelete.name} excluído.`);
      setToDelete(null);
      reload();
    } catch (err) {
      if (err instanceof OpenLoanError) {
        setDeleteBlocked(true);
        setDeleteError(deleteBlockedMessage(toDelete, err.keyCodes));
      } else if (err instanceof ApiError && err.status === 422) {
        setDeleteBlocked(true);
        setDeleteError('Você não pode excluir a própria conta enquanto está logado.');
      } else {
        setDeleteError('Não foi possível excluir o cadastro agora. Nada foi apagado — tente de novo.');
      }
    } finally {
      setDeleting(false);
    }
  };

  const showTable = loading || (!error && data && data.items.length > 0);

  return (
    <div className="page">
      <header className="page-head">
        <h1 className="page__title">Gerenciamento de Usuários</h1>
        <div className="page-head__actions">
          <div className="page-head__search">
            <TextField
              label="Buscar usuário"
              hideLabel
              type="search"
              icon={<SearchIcon width={18} height={18} />}
              placeholder="Buscar por nome, matrícula..."
              value={search.value}
              onChange={search.onChange}
            />
          </div>
          <ButtonLink to="/usuarios/novo" icon={<PlusIcon width={18} height={18} />}>
            Novo Usuário
          </ButtonLink>
        </div>
      </header>

      <div className="filters" role="group" aria-label="Filtros da listagem">
        <SelectField
          label="Perfil"
          placeholder="Todos"
          options={TYPE_OPTIONS}
          value={filters.type}
          onChange={(e: ChangeEvent<HTMLSelectElement>) =>
            setFilters((f) => ({ ...f, type: e.target.value as UserType | '', page: 1 }))
          }
        />
        {hasActiveFilters && (
          <Button variant="ghost" onClick={clearFilters}>
            Limpar filtros
          </Button>
        )}
      </div>

      <section className="table-card" aria-busy={loading} aria-label="Usuários cadastrados">
        {loading && (
          <p className="sr-only" role="status">
            Carregando usuários…
          </p>
        )}

        {showTable && (
          <div className="table-scroll">
            <table className="data-table">
              <caption className="sr-only">Usuários cadastrados</caption>
              <thead>
                <tr>
                  <th scope="col">Usuário</th>
                  <th scope="col">Perfil / tipo</th>
                  <th scope="col">Matrícula/Código</th>
                  <th scope="col">Celular/Contato</th>
                  <th scope="col" className="cell-actions">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <TableSkeleton />
                ) : (
                  data?.items.map((user) => (
                    <tr key={user.id}>
                      <td>
                        <div className="cell-holder">
                          <Avatar name={user.name} />
                          <div>
                            <div className="cell-title">{user.name}</div>
                            <div className="cell-sub">{user.email}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <UserTypeBadge type={user.type} />
                        {user.categoryId && categoryName.has(user.categoryId) && (
                          <div className="cell-sub">{categoryName.get(user.categoryId)}</div>
                        )}
                      </td>
                      <td>{user.registration}</td>
                      <td>
                        {user.phone || (
                          <span className="cell-none" aria-label="Sem contato">
                            —
                          </span>
                        )}
                      </td>
                      <td className="cell-actions">
                        <div className="row-actions">
                          <Link
                            className="icon-btn"
                            to={`/emprestimos?usuario=${user.id}&situacao=todos`}
                            aria-label={`Ver empréstimos de ${user.name}`}
                            title="Ver empréstimos"
                          >
                            <HistoryIcon width={18} height={18} />
                          </Link>
                          <Link
                            className="icon-btn"
                            to={`/usuarios/${user.id}`}
                            aria-label={`Editar ${user.name}`}
                            title="Editar"
                          >
                            <PencilIcon width={18} height={18} />
                          </Link>
                          <button
                            type="button"
                            className="icon-btn icon-btn--danger"
                            aria-label={`Excluir ${user.name}`}
                            title="Excluir"
                            onClick={() => openDelete(user)}
                          >
                            <TrashIcon width={18} height={18} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {!loading && error !== null && (
          <EmptyState
            tone="error"
            icon={<AlertIcon />}
            title="Não foi possível carregar os usuários"
            description="A lista não chegou do servidor. Confira a conexão da guarita e tente de novo — nenhum cadastro foi alterado."
          >
            <Button icon={<RefreshIcon width={18} height={18} />} onClick={reload}>
              Tentar novamente
            </Button>
          </EmptyState>
        )}

        {!loading && !error && data && data.total === 0 && hasActiveFilters && (
          <EmptyState
            icon={<SearchXIcon />}
            title="Nenhum usuário encontrado"
            description="Ninguém bate com a busca e o filtro aplicados. Confira o nome ou a matrícula, ou limpe os filtros para ver todos."
          >
            <Button variant="secondary" onClick={clearFilters}>
              Limpar filtros
            </Button>
          </EmptyState>
        )}

        {!loading && !error && data && data.total === 0 && !hasActiveFilters && (
          <EmptyState
            icon={<UsersIcon />}
            title="Nenhum usuário cadastrado"
            description="Cadastre alunos, professores e funcionários para que a leitura do QR Code já encontre os dados de quem retira a chave."
          >
            <ButtonLink to="/usuarios/novo" icon={<PlusIcon width={18} height={18} />}>
              Cadastrar primeiro usuário
            </ButtonLink>
          </EmptyState>
        )}

        {!error && (loading || (data && data.total > 0)) && (
          <footer className="table-footer">
            {loading || !data ? (
              <Skeleton width={160} />
            ) : (
              <>
                <span>
                  Mostrando <strong>{data.items.length}</strong> de <strong>{data.total}</strong> usuários
                </span>
                <Pagination
                  page={filters.page}
                  totalPages={totalPages}
                  onChange={(page) => setFilters((f) => ({ ...f, page }))}
                />
              </>
            )}
          </footer>
        )}
      </section>

      <ConfirmDialog
        open={toDelete !== null}
        title={toDelete ? `Excluir o cadastro de ${toDelete.name}?` : 'Excluir cadastro'}
        description={
          toDelete ? (
            <p>
              <strong>{toDelete.name}</strong> ({USER_TYPE_LABEL[toDelete.type]}, {toDelete.registration}) deixa de
              ter cadastro, e a leitura do QR Code não vai mais trazer os dados dessa pessoa. Não dá para desfazer.
            </p>
          ) : null
        }
        confirmLabel="Excluir cadastro"
        cancelLabel={deleteBlocked ? 'Fechar' : 'Cancelar'}
        confirmDisabled={deleteBlocked}
        loadingLabel="Excluindo..."
        loading={deleting}
        error={deleteError}
        onConfirm={handleDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}
