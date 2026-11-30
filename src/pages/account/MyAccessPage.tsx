import UserAccessPanel from '../../components/access/UserAccessPanel';
import '../../components/layout/AppShell.css';
import '../../components/ui/FormPage.css';
import './MyAccountPage.css';

/** Tela do usuário comum (aluno, professor, servidor): quais chaves restritas ele pode retirar. */
export default function MyAccessPage() {
  return (
    <div className="page">
      <h1 className="page__title details__title">Minhas chaves</h1>
      <div className="my-account__access">
        <UserAccessPanel />
      </div>
    </div>
  );
}
