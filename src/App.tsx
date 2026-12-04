import { Navigate, Route, Routes } from 'react-router-dom';
import RequireAuth from './auth/RequireAuth';
import RequireRole from './auth/RequireRole';
import { homePathFor, useAccessLevel } from './auth/roles';
import { useSession } from './auth/session';
import AppShell from './components/layout/AppShell';
import AccessListPage from './pages/access/AccessListPage';
import CategoryFormPage from './pages/access/CategoryFormPage';
import GroupFormPage from './pages/access/GroupFormPage';
import MyAccessPage from './pages/account/MyAccessPage';
import MyAccountPage from './pages/account/MyAccountPage';
import MyLoansPage from './pages/account/MyLoansPage';
import LoansListPage from './pages/loans/LoansListPage';
import LoginPage from './pages/LoginPage';
import NotFoundPage from './pages/NotFoundPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import SignUpPage from './pages/SignUpPage';
import SettingsPage from './pages/settings/SettingsPage';
import KeyDetailsPage from './pages/keys/KeyDetailsPage';
import KeyRegistrationPage from './pages/keys/KeyRegistrationPage';
import KeyWithdrawalScanPage from './pages/keys/KeyWithdrawalScanPage';
import KeysListPage from './pages/keys/KeysListPage';
import UserFormPage from './pages/users/UserFormPage';
import UsersListPage from './pages/users/UsersListPage';

/** "/" leva cada perfil para a própria tela inicial. */
function HomeRedirect() {
  const session = useSession();
  const level = useAccessLevel();
  return <Navigate to={session ? homePathFor(level) : '/login'} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomeRedirect />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/cadastro" element={<SignUpPage />} />
      <Route path="/redefinir-senha" element={<ResetPasswordPage />} />

      <Route element={<RequireAuth />}>
        {/* Guarita (admin ou guarda): leitor de QR Code e confirmação de retirada/devolução, em tela cheia. */}
        <Route element={<RequireRole allow={['admin', 'guarda']} />}>
          <Route path="/registro/:chaveId" element={<KeyRegistrationPage />} />
          <Route path="/chaves/retirada" element={<KeyWithdrawalScanPage />} />
        </Route>

        <Route element={<AppShell />}>
          {/* Todo perfil */}
          <Route path="/minha-conta" element={<MyAccountPage />} />
          <Route path="/minhas-chaves" element={<MyAccessPage />} />
          <Route path="/meus-emprestimos" element={<MyLoansPage />} />
          <Route path="/configuracoes" element={<SettingsPage />} />

          {/* Guarita (admin ou guarda) */}
          <Route element={<RequireRole allow={['admin', 'guarda']} />}>
            <Route path="/chaves" element={<KeysListPage />} />
            <Route path="/emprestimos" element={<LoansListPage />} />
          </Route>

          {/* Só admin: cadastros */}
          <Route element={<RequireRole allow={['admin']} />}>
            <Route path="/chaves/novo" element={<KeyDetailsPage />} />
            <Route path="/chaves/:id" element={<KeyDetailsPage />} />
            <Route path="/usuarios" element={<UsersListPage />} />
            <Route path="/usuarios/novo" element={<UserFormPage />} />
            <Route path="/usuarios/:id" element={<UserFormPage />} />
            <Route path="/acessos" element={<AccessListPage />} />
            <Route path="/acessos/tipos/novo" element={<CategoryFormPage />} />
            <Route path="/acessos/tipos/:id" element={<CategoryFormPage />} />
            <Route path="/acessos/grupos/novo" element={<GroupFormPage />} />
            <Route path="/acessos/grupos/:id" element={<GroupFormPage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
