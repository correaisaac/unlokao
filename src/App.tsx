import { Navigate, Route, Routes } from 'react-router-dom';
import AppShell from './components/layout/AppShell';
import ComingSoonPage from './pages/ComingSoonPage';
import LoginPage from './pages/LoginPage';
import NotFoundPage from './pages/NotFoundPage';
import UserFormPage from './pages/users/UserFormPage';
import UsersListPage from './pages/users/UsersListPage';
import KeyDetailsPage from './pages/keys/KeyDetailsPage';
import KeyRegistrationPage from './pages/keys/KeyRegistrationPage';
import KeysListPage from './pages/keys/KeysListPage';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/chaves" replace />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/registro/:chaveId" element={<KeyRegistrationPage />} />

      <Route element={<AppShell />}>
        <Route path="/chaves" element={<KeysListPage />} />
        <Route path="/chaves/novo" element={<KeyDetailsPage />} />
        <Route path="/chaves/:id" element={<KeyDetailsPage />} />
        <Route path="/emprestimos" element={<ComingSoonPage title="Empréstimos Ativos" />} />
        <Route path="/usuarios" element={<UsersListPage />} />
        <Route path="/usuarios/novo" element={<UserFormPage />} />
        <Route path="/usuarios/:id" element={<UserFormPage />} />
        <Route path="/configuracoes" element={<ComingSoonPage title="Configurações" />} />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
