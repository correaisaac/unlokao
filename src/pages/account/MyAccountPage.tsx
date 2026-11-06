import { useSession } from '../../auth/session';
import IdCardPanel from '../../components/account/IdCardPanel';
import '../../components/layout/AppShell.css';
import '../../components/ui/FormPage.css';
import './MyAccountPage.css';

/** Tela do usuário comum (aluno, professor, servidor): só a carteirinha, com o QR Code centralizado. */
export default function MyAccountPage() {
  const session = useSession();
  if (!session) return null;

  return (
    <div className="page">
      <h1 className="page__title details__title">Minha carteirinha</h1>
      <div className="my-account__center">
        <IdCardPanel userId={session.user.id} />
      </div>
    </div>
  );
}
