import { AlertIcon } from '../components/icons';
import { ButtonLink } from '../components/ui/Button';
import { EmptyState } from '../components/ui/Feedback';

export default function NotFoundPage() {
  return (
    <main className="not-found">
      <div className="tag-card not-found__card">
        <EmptyState
          tone="error"
          icon={<AlertIcon />}
          title="Página não encontrada"
          description="O endereço não existe. Se você chegou aqui por um QR Code, leia o código de novo."
        >
          <ButtonLink to="/chaves">Ir para a listagem de chaves</ButtonLink>
        </EmptyState>
      </div>
    </main>
  );
}
