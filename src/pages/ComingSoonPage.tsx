import { KeyIcon } from '../components/icons';
import { ButtonLink } from '../components/ui/Button';
import { EmptyState } from '../components/ui/Feedback';
import '../components/layout/AppShell.css';

export default function ComingSoonPage({ title }: { title: string }) {
  return (
    <div className="page">
      <h1 className="page__title">{title}</h1>
      <EmptyState
        icon={<KeyIcon />}
        title="Esta tela ainda não está disponível"
        description="Por enquanto, use a listagem para consultar, cadastrar e editar chaves."
      >
        <ButtonLink to="/chaves" variant="secondary">
          Ir para a listagem de chaves
        </ButtonLink>
      </EmptyState>
    </div>
  );
}
