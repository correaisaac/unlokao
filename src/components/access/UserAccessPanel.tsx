import { useState } from 'react';
import { Link } from 'react-router-dom';
import { RefreshIcon, TrashIcon } from '../icons';
import { Badge } from '../ui/Badge';
import Button from '../ui/Button';
import { Alert, Skeleton } from '../ui/Feedback';
import { SelectField, TextField } from '../ui/Fields';
import KeyTag from '../ui/KeyTag';
import { useToast } from '../ui/Toast';
import { useAsyncData } from '../../hooks/useAsyncData';
import { ApiError } from '../../services/apiClient';
import { accessService } from '../../services/accessService';
import { keyService } from '../../services/keyService';
import type { DirectAuthorization, KeySummary } from '../../types/access';
import { formatDate } from '../../utils/dates';
import './UserAccessPanel.css';

interface UserAccessPanelProps {
  /** Pessoa consultada. Sem `userId`, mostra o acesso de quem está logado (somente leitura). */
  userId?: string;
  personName?: string;
  /** Admin: pode dar e tirar acesso chave a chave. */
  editable?: boolean;
  /** O tipo foi trocado no formulário, mas ainda não salvo. */
  categoryChangePending?: boolean;
}

function validityLabel(authorization: DirectAuthorization): string {
  if (!authorization.validUntil) return 'Sem data de validade';
  const date = formatDate(authorization.validUntil);
  return authorization.active ? `Vale até ${date}` : `Venceu em ${date}`;
}

function KeyLine({ keyInfo }: { keyInfo: KeySummary }) {
  return (
    <span className="user-access__key">
      <KeyTag code={keyInfo.code} />
      <span>
        {keyInfo.room}
        {keyInfo.block && ` · Bloco ${keyInfo.block}`}
      </span>
    </span>
  );
}

/** Quais chaves restritas a pessoa pode retirar e de onde vem cada acesso (tipo, grupo ou lista da chave). */
export default function UserAccessPanel({ userId, personName, editable = false, categoryChangePending }: UserAccessPanelProps) {
  const toast = useToast();
  const access = useAsyncData(
    () => (userId ? accessService.getUserAccess(userId) : accessService.getMyAccess()),
    [userId],
  );
  // Só o admin escolhe chaves para dar acesso: as restritas, que são as únicas em que a lista vale.
  const restrictedKeys = useAsyncData(
    () => (editable ? accessService.listAllKeys().then((keys) => keys.filter((k) => k.restricted)) : Promise.resolve([])),
    [editable],
  );
  const [keyId, setKeyId] = useState('');
  const [validUntil, setValidUntil] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [addError, setAddError] = useState<string | undefined>();

  const data = access.data;
  const who = personName ?? 'Esta pessoa';
  const directIds = new Set(data?.authorizations.map((a) => a.key.id) ?? []);
  const keyOptions = (restrictedKeys.data ?? [])
    .filter((k) => !directIds.has(k.id))
    .map((k) => ({ value: k.id, label: `#${k.code} — ${k.room}` }));

  const add = async () => {
    if (!userId) return;
    if (!keyId) {
      setAddError('Escolha a chave.');
      return;
    }
    const key = restrictedKeys.data?.find((k) => k.id === keyId);
    setBusyId('add');
    setAddError(undefined);
    try {
      await keyService.addAuthorization(keyId, userId, validUntil);
      toast.success(`${who} agora pode retirar a chave #${key?.code ?? ''}.`);
      setKeyId('');
      setValidUntil('');
      access.reload();
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) setAddError('Essa pessoa já tem acesso direto a esta chave.');
      else toast.error('Não foi possível dar o acesso agora. Nada foi alterado — tente de novo.');
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (authorization: DirectAuthorization) => {
    setBusyId(authorization.id);
    try {
      await keyService.removeAuthorization(authorization.key.id, authorization.id);
      toast.success(`Acesso direto à chave #${authorization.key.code} removido.`);
      access.reload();
    } catch {
      toast.error(`Não foi possível tirar o acesso à chave #${authorization.key.code}. Tente de novo.`);
    } finally {
      setBusyId(null);
    }
  };

  if (access.loading && !data) {
    return (
      <section className="panel user-access" aria-busy="true">
        <h2>Chaves que pode retirar</h2>
        <Skeleton height={64} />
      </section>
    );
  }

  if (access.error || !data) {
    return (
      <section className="panel user-access">
        <h2>Chaves que pode retirar</h2>
        <Alert tone="error">Não foi possível carregar os acessos desta pessoa.</Alert>
        <div>
          <Button variant="secondary" size="sm" icon={<RefreshIcon width={16} height={16} />} onClick={access.reload}>
            Tentar novamente
          </Button>
        </div>
      </section>
    );
  }

  const { category, authorizations } = data;
  const groupsWithKeys = category?.groups ?? [];

  return (
    <section className="panel user-access" aria-labelledby="user-access-title">
      <h2 id="user-access-title">Chaves que pode retirar</h2>
      <p className="user-access__hint">
        Chaves livres: qualquer pessoa cadastrada pode retirar. Abaixo estão as chaves <strong>restritas</strong>{' '}
        liberadas para {userId ? 'esta pessoa' : 'você'}.
      </p>

      {categoryChangePending && (
        <Alert tone="info">O tipo de usuário mudou no formulário. Salve as alterações para o novo acesso valer.</Alert>
      )}

      <div className="user-access__block">
        <h3>Pelo tipo de usuário</h3>
        {!category && (
          <p className="user-access__hint">
            {userId ? 'Sem tipo de usuário.' : 'Você não tem um tipo de usuário.'}
            {editable && ' Escolha um tipo no formulário para liberar um grupo de chaves de uma vez.'}
          </p>
        )}
        {category?.fullAccess && (
          <Alert tone="success">
            Tipo <strong>{category.name}</strong>: pode retirar <strong>todas as chaves</strong>, inclusive as restritas.
          </Alert>
        )}
        {category && !category.fullAccess && groupsWithKeys.length === 0 && (
          <p className="user-access__hint">
            O tipo <strong>{category.name}</strong> ainda não tem grupos de chaves.
            {editable && (
              <>
                {' '}
                <Link to={`/acessos/tipos/${category.id}`}>Editar o tipo</Link>
              </>
            )}
          </p>
        )}
        {category &&
          !category.fullAccess &&
          groupsWithKeys.map((group) => (
            <div key={group.id} className="user-access__group">
              <p className="user-access__group-title">
                <Badge tone="primary">{category.name}</Badge>
                <span>
                  grupo <strong>{group.name}</strong>
                </span>
              </p>
              {group.keys.length === 0 ? (
                <p className="user-access__hint">Grupo sem chaves.</p>
              ) : (
                <ul className="user-access__list">
                  {group.keys.map((key) => (
                    <li key={key.id}>
                      <KeyLine keyInfo={key} />
                      {!key.restricted && <Badge>Livre</Badge>}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
      </div>

      <div className="user-access__block">
        <h3>Acesso direto, chave a chave</h3>

        {editable && (
          <div className="user-access__add">
            <SelectField
              label="Chave restrita"
              placeholder={restrictedKeys.loading ? 'Carregando chaves…' : 'Selecione'}
              options={keyOptions}
              value={keyId}
              onChange={(e) => {
                setKeyId(e.target.value);
                setAddError(undefined);
              }}
              error={addError}
              disabled={restrictedKeys.loading}
            />
            <TextField
              label="Válido até"
              type="date"
              value={validUntil}
              onChange={(e) => setValidUntil(e.target.value)}
              // O painel fica dentro do formulário do usuário: Enter aqui não pode salvar o cadastro.
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void add();
                }
              }}
              optionalHint
            />
            <Button
              variant="secondary"
              loading={busyId === 'add'}
              loadingLabel="Salvando..."
              onClick={() => void add()}
              className="user-access__add-btn"
            >
              Dar acesso
            </Button>
          </div>
        )}
        {editable && !restrictedKeys.loading && (restrictedKeys.data?.length ?? 0) === 0 && (
          <p className="user-access__hint">
            Nenhuma chave é restrita. Marque “Só quem está na lista pode retirar” na tela da chave.
          </p>
        )}

        {authorizations.length === 0 ? (
          <p className="user-access__hint">Nenhuma chave liberada individualmente.</p>
        ) : (
          <ul className="user-access__list" aria-label="Acessos diretos">
            {authorizations.map((authorization) => (
              <li key={authorization.id}>
                <KeyLine keyInfo={authorization.key} />
                <span className="user-access__validity">{validityLabel(authorization)}</span>
                {!authorization.active && <Badge tone="warning">Vencido</Badge>}
                {!authorization.key.restricted && <Badge>Chave livre</Badge>}
                {editable && (
                  <Button
                    variant="ghost"
                    size="sm"
                    loading={busyId === authorization.id}
                    aria-label={`Tirar acesso à chave ${authorization.key.code}`}
                    title="Tirar acesso"
                    icon={<TrashIcon width={16} height={16} />}
                    onClick={() => void remove(authorization)}
                  />
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
