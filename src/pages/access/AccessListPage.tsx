import { Link } from 'react-router-dom';
import { AlertIcon, KeyIcon, PencilIcon, PlusIcon, RefreshIcon, ShieldIcon } from '../../components/icons';
import { Badge } from '../../components/ui/Badge';
import Button, { ButtonLink } from '../../components/ui/Button';
import { EmptyState, Skeleton } from '../../components/ui/Feedback';
import KeyTag from '../../components/ui/KeyTag';
import { useAsyncData } from '../../hooks/useAsyncData';
import { accessService } from '../../services/accessService';
import type { KeyGroup, UserCategory } from '../../types/access';
import '../../components/ui/DataTable.css';
import '../../components/ui/FormPage.css';
import './AccessPages.css';

/** Quantas etiquetas de chave aparecem na linha do grupo antes do "+N". */
const KEYS_PREVIEW = 4;

function LoadError({ what, onRetry }: { what: string; onRetry: () => void }) {
  return (
    <EmptyState
      tone="error"
      icon={<AlertIcon />}
      title={`Não foi possível carregar ${what}`}
      description="A lista não chegou do servidor. Confira a conexão e tente de novo — nada foi alterado."
    >
      <Button icon={<RefreshIcon width={18} height={18} />} onClick={onRetry}>
        Tentar novamente
      </Button>
    </EmptyState>
  );
}

function CategoryAccess({ category }: { category: UserCategory }) {
  if (category.fullAccess) return <Badge tone="success">Todas as chaves</Badge>;
  if (category.groups.length === 0) return <span className="cell-none">Nenhum grupo (só chaves livres)</span>;
  return (
    <span className="access-badges">
      {category.groups.map((g) => (
        <Badge key={g.id} tone="primary">
          {g.name}
        </Badge>
      ))}
    </span>
  );
}

function CategoriesTable({ categories }: { categories: UserCategory[] }) {
  return (
    <div className="table-scroll">
      <table className="data-table">
        <caption className="sr-only">Tipos de usuário</caption>
        <thead>
          <tr>
            <th scope="col">Tipo</th>
            <th scope="col">Pode retirar</th>
            <th scope="col">Pessoas</th>
            <th scope="col" className="cell-actions">
              Ações
            </th>
          </tr>
        </thead>
        <tbody>
          {categories.map((category) => (
            <tr key={category.id}>
              <td>
                <div className="cell-title">{category.name}</div>
                {category.description && <div className="cell-sub">{category.description}</div>}
              </td>
              <td>
                <CategoryAccess category={category} />
              </td>
              <td>{category.userCount}</td>
              <td className="cell-actions">
                <div className="row-actions">
                  <Link
                    className="icon-btn"
                    to={`/acessos/tipos/${category.id}`}
                    aria-label={`Editar o tipo ${category.name}`}
                    title="Editar"
                  >
                    <PencilIcon width={18} height={18} />
                  </Link>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function GroupsTable({ groups, categories }: { groups: KeyGroup[]; categories: UserCategory[] }) {
  return (
    <div className="table-scroll">
      <table className="data-table">
        <caption className="sr-only">Grupos de chaves</caption>
        <thead>
          <tr>
            <th scope="col">Grupo</th>
            <th scope="col">Chaves</th>
            <th scope="col">Usado pelos tipos</th>
            <th scope="col" className="cell-actions">
              Ações
            </th>
          </tr>
        </thead>
        <tbody>
          {groups.map((group) => {
            const usedBy = categories.filter((c) => c.groups.some((g) => g.id === group.id));
            const hidden = group.keys.length - KEYS_PREVIEW;
            return (
              <tr key={group.id}>
                <td>
                  <div className="cell-title">{group.name}</div>
                  {group.description && <div className="cell-sub">{group.description}</div>}
                </td>
                <td>
                  {group.keys.length === 0 ? (
                    <span className="cell-none">Sem chaves</span>
                  ) : (
                    <span className="access-badges">
                      {group.keys.slice(0, KEYS_PREVIEW).map((k) => (
                        <KeyTag key={k.id} code={k.code} />
                      ))}
                      {hidden > 0 && <Badge>+{hidden}</Badge>}
                    </span>
                  )}
                </td>
                <td>
                  {usedBy.length === 0 ? (
                    <span className="cell-none">Nenhum</span>
                  ) : (
                    usedBy.map((c) => c.name).join(', ')
                  )}
                </td>
                <td className="cell-actions">
                  <div className="row-actions">
                    <Link
                      className="icon-btn"
                      to={`/acessos/grupos/${group.id}`}
                      aria-label={`Editar o grupo ${group.name}`}
                      title="Editar"
                    >
                      <PencilIcon width={18} height={18} />
                    </Link>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** Tipos de usuário (quem pode o quê) e grupos de chaves (as "tags" que os tipos usam). */
export default function AccessListPage() {
  const categories = useAsyncData(() => accessService.listCategories(), []);
  const groups = useAsyncData(() => accessService.listGroups(), []);

  return (
    <div className="page">
      <header className="page-head">
        <h1 className="page__title">Tipos de usuário e grupos de chaves</h1>
      </header>
      <p className="access-page__intro">
        O <strong>tipo de usuário</strong> diz quais chaves restritas a pessoa pode retirar: todas (ex.: Zelador) ou só as
        de alguns <strong>grupos de chaves</strong> (ex.: Monitor de laboratório → grupo Laboratórios). O perfil (aluno,
        guarda, admin…) continua decidindo o que a pessoa faz no sistema.
      </p>

      <section className="table-card access-page__section" aria-labelledby="tipos-title" aria-busy={categories.loading}>
        <div className="access-page__section-head">
          <h2 id="tipos-title">
            <ShieldIcon width={18} height={18} aria-hidden="true" /> Tipos de usuário
          </h2>
          <ButtonLink to="/acessos/tipos/novo" icon={<PlusIcon width={18} height={18} />}>
            Novo tipo
          </ButtonLink>
        </div>
        {categories.loading && !categories.data && <Skeleton height={120} />}
        {categories.error !== null && <LoadError what="os tipos" onRetry={categories.reload} />}
        {categories.data?.length === 0 && (
          <EmptyState
            icon={<ShieldIcon />}
            title="Nenhum tipo de usuário"
            description="Crie um tipo como “Zelador” (todas as chaves) ou “Monitor de laboratório” (só um grupo de chaves)."
          />
        )}
        {categories.data && categories.data.length > 0 && <CategoriesTable categories={categories.data} />}
      </section>

      <section className="table-card access-page__section" aria-labelledby="grupos-title" aria-busy={groups.loading}>
        <div className="access-page__section-head">
          <h2 id="grupos-title">
            <KeyIcon width={18} height={18} aria-hidden="true" /> Grupos de chaves
          </h2>
          <ButtonLink to="/acessos/grupos/novo" icon={<PlusIcon width={18} height={18} />}>
            Novo grupo
          </ButtonLink>
        </div>
        {groups.loading && !groups.data && <Skeleton height={120} />}
        {groups.error !== null && <LoadError what="os grupos" onRetry={groups.reload} />}
        {groups.data?.length === 0 && (
          <EmptyState
            icon={<KeyIcon />}
            title="Nenhum grupo de chaves"
            description="Agrupe chaves que andam juntas (ex.: todos os laboratórios) para liberar de uma vez por um tipo de usuário."
          />
        )}
        {groups.data && groups.data.length > 0 && (
          <GroupsTable groups={groups.data} categories={categories.data ?? []} />
        )}
      </section>
    </div>
  );
}
