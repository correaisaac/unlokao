import { useState, type KeyboardEvent } from 'react';
import { SearchIcon, TrashIcon } from '../../components/icons';
import { Badge } from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import { Alert, Avatar, Skeleton } from '../../components/ui/Feedback';
import { TextField } from '../../components/ui/Fields';
import { useToast } from '../../components/ui/Toast';
import { useAsyncData } from '../../hooks/useAsyncData';
import { useDebouncedSearch } from '../../hooks/useDebouncedSearch';
import { useUserList } from '../../hooks/useUsers';
import { accessService } from '../../services/accessService';
import { ApiError } from '../../services/apiClient';
import { keyService } from '../../services/keyService';
import type { KeyAuthorization, KeyRecord } from '../../types/key';
import { formatDate } from '../../utils/dates';
import './KeyAccessPanel.css';

const SEARCH_LIMIT = 5;

function authorizationLabel(authorization: KeyAuthorization): string {
  if (!authorization.validUntil) return 'Sem data de validade';
  const date = formatDate(authorization.validUntil);
  return authorization.active ? `Vale até ${date}` : `Venceu em ${date}`;
}

/** Quem pode retirar a chave. As mudanças valem na hora, sem depender de "Salvar Alterações". */
export default function KeyAccessPanel({ keyRecord }: { keyRecord: KeyRecord }) {
  const toast = useToast();
  const [restricted, setRestricted] = useState(keyRecord.restricted);
  const [switching, setSwitching] = useState(false);
  const [search, setSearch] = useState('');
  const searchField = useDebouncedSearch(setSearch);
  const [validUntil, setValidUntil] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const list = useAsyncData(() => keyService.listAuthorizations(keyRecord.id), [keyRecord.id]);
  // Tipos de usuário que também liberam esta chave: acesso total ou um grupo que a contém.
  const viaCategories = useAsyncData(async () => {
    const [categories, groups] = await Promise.all([
      accessService.listCategories(),
      accessService.listGroups(keyRecord.id),
    ]);
    const groupIds = new Set(groups.map((g) => g.id));
    return categories
      .filter((c) => c.fullAccess || c.groups.some((g) => groupIds.has(g.id)))
      .map((c) => ({
        ...c,
        via: c.fullAccess ? 'todas as chaves' : `grupo ${c.groups.filter((g) => groupIds.has(g.id)).map((g) => g.name).join(', ')}`,
      }));
  }, [keyRecord.id]);
  const categoriesWithAccess = viaCategories.data ?? [];
  const authorizations = list.data ?? [];
  const results = useUserList({ search, type: '', page: 1, pageSize: SEARCH_LIMIT });
  const listedIds = new Set(authorizations.map((authorization) => authorization.person.id));
  // Enquanto a busca nova carrega, a resposta da anterior não aparece: daria para adicionar a pessoa errada.
  const candidates =
    search.trim() && !results.loading ? (results.data?.items ?? []).filter((user) => !listedIds.has(user.id)) : [];

  const toggleRestricted = async (next: boolean) => {
    setSwitching(true);
    setError(null);
    try {
      await keyService.setRestricted(keyRecord.id, next);
      setRestricted(next);
      toast.success(
        next
          ? `Chave #${keyRecord.code} restrita: só quem tem acesso pode retirar.`
          : `Chave #${keyRecord.code} liberada para qualquer pessoa.`,
      );
    } catch {
      setError('Não foi possível mudar a regra desta chave agora. Nada foi alterado — tente de novo.');
    } finally {
      setSwitching(false);
    }
  };

  const add = async (userId: string) => {
    setBusyId(userId);
    setError(null);
    try {
      await keyService.addAuthorization(keyRecord.id, userId, validUntil);
      const name = results.data?.items.find((u) => u.id === userId)?.name ?? 'A pessoa';
      toast.success(`${name} agora pode retirar a chave #${keyRecord.code}.`);
      searchField.reset();
      setSearch('');
      setValidUntil('');
      list.reload();
    } catch (err) {
      setError(
        err instanceof ApiError && err.status === 409
          ? 'Essa pessoa já está na lista desta chave.'
          : 'Não foi possível adicionar essa pessoa agora. Tente de novo.',
      );
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (authorization: KeyAuthorization) => {
    setBusyId(authorization.id);
    setError(null);
    try {
      await keyService.removeAuthorization(keyRecord.id, authorization.id);
      toast.success(`${authorization.person.name} saiu da lista da chave #${keyRecord.code}.`);
      list.reload();
    } catch {
      setError(`Não foi possível tirar ${authorization.person.name} da lista agora. Tente de novo.`);
    } finally {
      setBusyId(null);
    }
  };

  // O painel fica dentro do formulário da chave: Enter aqui não pode salvar a chave.
  const ignoreEnter = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') e.preventDefault();
  };

  const nobodyCanWithdraw =
    !list.loading &&
    !list.error &&
    !viaCategories.loading &&
    categoriesWithAccess.length === 0 &&
    !authorizations.some((item) => item.active);

  return (
    <section className="panel access">
      <h2>Quem pode retirar</h2>

      {error && <Alert tone="error">{error}</Alert>}

      <label className="access__toggle">
        <input
          type="checkbox"
          checked={restricted}
          disabled={switching}
          onChange={(e) => void toggleRestricted(e.target.checked)}
        />
        Só quem está na lista pode retirar esta chave
      </label>
      {!restricted && <p className="access__hint">Chave livre: qualquer pessoa cadastrada pode retirar.</p>}

      {restricted && (
        <>
          {nobodyCanWithdraw && (
            <Alert tone="warning">Ninguém pode retirar esta chave enquanto não houver uma autorização válida.</Alert>
          )}

          {categoriesWithAccess.length > 0 && (
            <div className="access__via">
              <p className="access__hint">Também podem retirar, pelo tipo de usuário:</p>
              <ul>
                {categoriesWithAccess.map((c) => (
                  <li key={c.id}>
                    <Badge tone="primary">{c.name}</Badge>
                    <span className="access__hint">
                      {c.via} · {c.userCount === 1 ? '1 pessoa' : `${c.userCount} pessoas`}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="access__add">
            <TextField
              label="Adicionar pessoa"
              type="search"
              icon={<SearchIcon width={18} height={18} />}
              placeholder="Nome, e-mail ou matrícula"
              autoComplete="off"
              value={searchField.value}
              onChange={searchField.onChange}
              onKeyDown={ignoreEnter}
              hint="Só pessoas já cadastradas entram na lista."
            />
            <TextField
              label="Válida até"
              type="date"
              value={validUntil}
              onChange={(e) => setValidUntil(e.target.value)}
              onKeyDown={ignoreEnter}
              optionalHint
            />
          </div>

          {candidates.length > 0 && (
            <ul className="access__list access__list--results" aria-label="Pessoas encontradas">
              {candidates.map((user) => (
                <li key={user.id}>
                  <Avatar name={user.name} />
                  <span className="access__person">
                    <strong>{user.name}</strong>
                    <span>Matrícula {user.registration}</span>
                  </span>
                  <Button variant="secondary" size="sm" loading={busyId === user.id} onClick={() => void add(user.id)}>
                    Adicionar
                  </Button>
                </li>
              ))}
            </ul>
          )}
          {search.trim() && !results.loading && candidates.length === 0 && (
            <p className="access__hint">Ninguém para adicionar com essa busca.</p>
          )}

          {list.loading && authorizations.length === 0 ? (
            <Skeleton height={48} />
          ) : (
            authorizations.length > 0 && (
              <ul className="access__list" aria-label="Pessoas autorizadas">
                {authorizations.map((authorization) => (
                  <li key={authorization.id}>
                    <Avatar name={authorization.person.name} />
                    <span className="access__person">
                      <strong>{authorization.person.name}</strong>
                      <span>
                        Matrícula {authorization.person.registration} · {authorizationLabel(authorization)}
                      </span>
                    </span>
                    {!authorization.active && <Badge tone="warning">Vencida</Badge>}
                    <Button
                      variant="ghost"
                      size="sm"
                      loading={busyId === authorization.id}
                      aria-label={`Tirar ${authorization.person.name} da lista`}
                      title="Tirar da lista"
                      icon={<TrashIcon width={16} height={16} />}
                      onClick={() => void remove(authorization)}
                    />
                  </li>
                ))}
              </ul>
            )
          )}
        </>
      )}
    </section>
  );
}
