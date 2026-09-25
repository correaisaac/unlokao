import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AlertIcon, KeyIcon, PlusIcon, RefreshIcon, SearchIcon, SearchXIcon } from '../../components/icons';
import { BlockBadge, StatusBadge } from '../../components/ui/Badge';
import Button, { ButtonLink } from '../../components/ui/Button';
import { Alert, Avatar, EmptyState, Skeleton } from '../../components/ui/Feedback';
import { SelectField, TextField } from '../../components/ui/Fields';
import KeyTag from '../../components/ui/KeyTag';
import Pagination from '../../components/ui/Pagination';
import { BLOCKS, INSTITUTES } from '../../constants/locations';
import { useKeyList } from '../../hooks/useKeys';
import type { KeyListFilters, KeyStatus } from '../../types/key';
import KeyRowMenu from './KeyRowMenu';
import '../../components/layout/AppShell.css';
import './KeysListPage.css';

const PAGE_SIZE = 8;
const SEARCH_DELAY_MS = 300;

const EMPTY_FILTERS: KeyListFilters = {
  search: '',
  institute: '',
  block: '',
  status: '',
  page: 1,
  pageSize: PAGE_SIZE,
};

const INSTITUTE_OPTIONS = INSTITUTES.map((name) => ({ value: name, label: name }));
const BLOCK_OPTIONS = BLOCKS.map((block) => ({ value: block, label: `Bloco ${block}` }));
const STATUS_OPTIONS = [
  { value: 'available', label: 'Disponível' },
  { value: 'in_use', label: 'Em Uso' },
];

function TableSkeleton() {
  return (
    <>
      {Array.from({ length: 6 }, (_, row) => (
        <tr key={row} aria-hidden="true">
          <td><Skeleton width={64} height={28} /></td>
          <td>
            <Skeleton width={180} />
            <div className="cell-gap" />
            <Skeleton width={80} height={12} />
          </td>
          <td><Skeleton width={170} /></td>
          <td><Skeleton width={90} /></td>
          <td><Skeleton width={140} /></td>
          <td><Skeleton width={28} height={28} /></td>
        </tr>
      ))}
    </>
  );
}

export default function KeysListPage() {
  const [filters, setFilters] = useState<KeyListFilters>(EMPTY_FILTERS);
  const [searchInput, setSearchInput] = useState('');
  const searchTimer = useRef<number | undefined>(undefined);
  const { data, error, loading, reload } = useKeyList(filters);

  // Aviso vindo de outra tela (ex: chave excluída). Lê uma vez e limpa o estado da navegação.
  const location = useLocation();
  const navigate = useNavigate();
  const [notice] = useState<string | null>(
    (location.state as { notice?: string } | null)?.notice ?? null,
  );
  useEffect(() => {
    if (location.state) navigate('.', { replace: true, state: null });
  }, [location.state, navigate]);

  useEffect(() => () => window.clearTimeout(searchTimer.current), []);

  const hasActiveFilters = !!(filters.search || filters.institute || filters.block || filters.status);

  const handleSearch = (e: ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchInput(value);
    window.clearTimeout(searchTimer.current);
    searchTimer.current = window.setTimeout(
      () => setFilters((f) => ({ ...f, search: value, page: 1 })),
      SEARCH_DELAY_MS,
    );
  };

  const handleFilter = (name: 'institute' | 'block' | 'status') => (e: ChangeEvent<HTMLSelectElement>) =>
    setFilters((f) => ({ ...f, [name]: e.target.value as KeyStatus | string, page: 1 }));

  const clearFilters = () => {
    window.clearTimeout(searchTimer.current);
    setSearchInput('');
    setFilters(EMPTY_FILTERS);
  };

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  const renderBody = () => {
    if (loading) return <TableSkeleton />;
    return data?.items.map((key) => (
      <tr key={key.id}>
        <td>
          <KeyTag code={key.code} />
        </td>
        <td>
          <div className="cell-title">{key.roomName}</div>
          <div className="cell-sub">{key.floor}</div>
        </td>
        <td>
          <div className="cell-location">
            <span>{key.institute}</span>
            <BlockBadge block={key.block} />
          </div>
        </td>
        <td>
          <StatusBadge status={key.status} />
        </td>
        <td>
          {key.currentHolder ? (
            <div className="cell-holder">
              <Avatar name={key.currentHolder.name} />
              {key.currentHolder.name}
            </div>
          ) : (
            <span className="cell-none" aria-label="Sem responsável">
              —
            </span>
          )}
        </td>
        <td className="cell-actions">
          <KeyRowMenu keyRecord={key} />
        </td>
      </tr>
    ));
  };

  const showTable = loading || (!error && data && data.items.length > 0);

  return (
    <div className="page">
      <header className="page-head">
        <h1 className="page__title">Gerenciamento de Chaves</h1>
        <div className="page-head__actions">
          <div className="page-head__search">
            <TextField
              label="Buscar chave"
              hideLabel
              type="search"
              icon={<SearchIcon width={18} height={18} />}
              placeholder="Buscar por sala, número..."
              value={searchInput}
              onChange={handleSearch}
            />
          </div>
          <ButtonLink to="/chaves/novo" icon={<PlusIcon width={18} height={18} />}>
            Nova Chave
          </ButtonLink>
        </div>
      </header>

      {notice && (
        <div className="page__notice">
          <Alert tone="success">{notice}</Alert>
        </div>
      )}

      <div className="filters" role="group" aria-label="Filtros da listagem">
        <SelectField
          label="Instituto"
          placeholder="Todos"
          options={INSTITUTE_OPTIONS}
          value={filters.institute}
          onChange={handleFilter('institute')}
        />
        <SelectField
          label="Bloco"
          placeholder="Todos"
          options={BLOCK_OPTIONS}
          value={filters.block}
          onChange={handleFilter('block')}
        />
        <SelectField
          label="Status"
          placeholder="Todos"
          options={STATUS_OPTIONS}
          value={filters.status}
          onChange={handleFilter('status')}
        />
        {hasActiveFilters && (
          <Button variant="ghost" onClick={clearFilters}>
            Limpar filtros
          </Button>
        )}
      </div>

      <section className="table-card" aria-busy={loading} aria-label="Chaves cadastradas">
        {loading && (
          <p className="sr-only" role="status">
            Carregando chaves…
          </p>
        )}

        {showTable && (
          <div className="table-scroll">
            <table className="keys-table">
              <caption className="sr-only">Chaves cadastradas</caption>
              <thead>
                <tr>
                  <th scope="col">Chave</th>
                  <th scope="col">Sala/Laboratório</th>
                  <th scope="col">Localização</th>
                  <th scope="col">Status</th>
                  <th scope="col">Responsável Atual</th>
                  <th scope="col" className="cell-actions">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody>{renderBody()}</tbody>
            </table>
          </div>
        )}

        {!loading && error !== null && (
          <EmptyState
            tone="error"
            icon={<AlertIcon />}
            title="Não foi possível carregar as chaves"
            description="A lista não chegou do servidor. Confira a conexão da guarita e tente de novo — nenhuma chave foi alterada."
          >
            <Button icon={<RefreshIcon width={18} height={18} />} onClick={reload}>
              Tentar novamente
            </Button>
          </EmptyState>
        )}

        {!loading && !error && data && data.items.length === 0 && hasActiveFilters && (
          <EmptyState
            icon={<SearchXIcon />}
            title="Nenhuma chave encontrada"
            description="Nenhuma chave bate com a busca e os filtros aplicados. Confira o número ou o nome da sala, ou limpe os filtros para ver todas."
          >
            <Button variant="secondary" onClick={clearFilters}>
              Limpar filtros
            </Button>
          </EmptyState>
        )}

        {!loading && !error && data && data.items.length === 0 && !hasActiveFilters && (
          <EmptyState
            icon={<KeyIcon />}
            title="Nenhuma chave cadastrada"
            description="Cadastre a primeira chave para gerar o QR Code que será colado na chave ou na porta da sala."
          >
            <ButtonLink to="/chaves/novo" icon={<PlusIcon width={18} height={18} />}>
              Cadastrar primeira chave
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
                  Mostrando <strong>{data.items.length}</strong> de <strong>{data.total}</strong> chaves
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
    </div>
  );
}
