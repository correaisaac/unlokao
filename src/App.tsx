import { Navigate, Route, Routes } from 'react-router-dom';
import RequireAuth from './auth/RequireAuth';
import AppShell from './components/layout/AppShell';
import LoansListPage from './pages/loans/LoansListPage';
import LoginPage from './pages/LoginPage';
import NotFoundPage from './pages/NotFoundPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import SettingsPage from './pages/settings/SettingsPage';
import KeyDetailsPage from './pages/keys/KeyDetailsPage';
import KeyRegistrationPage from './pages/keys/KeyRegistrationPage';
import KeyWithdrawalScanPage from './pages/keys/KeyWithdrawalScanPage';
import KeysListPage from './pages/keys/KeysListPage';
import UserFormPage from './pages/users/UserFormPage';
import UsersListPage from './pages/users/UsersListPage';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/chaves" replace />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/redefinir-senha" element={<ResetPasswordPage />} />

      <Route element={<RequireAuth />}>
        <Route path="/registro/:chaveId" element={<KeyRegistrationPage />} />
        <Route path="/chaves/retirada" element={<KeyWithdrawalScanPage />} />

        <Route element={<AppShell />}>
          <Route path="/chaves" element={<KeysListPage />} />
          <Route path="/chaves/novo" element={<KeyDetailsPage />} />
          <Route path="/chaves/:id" element={<KeyDetailsPage />} />
          <Route path="/emprestimos" element={<LoansListPage />} />
          <Route path="/usuarios" element={<UsersListPage />} />
          <Route path="/usuarios/novo" element={<UserFormPage />} />
          <Route path="/usuarios/:id" element={<UserFormPage />} />
          <Route path="/configuracoes" element={<SettingsPage />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
