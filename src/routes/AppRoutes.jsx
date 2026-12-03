import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from '../components/auth/ProtectedRoute';
import RoleGate from '../components/auth/RoleGate';
import AcessoNegado from '../pages/AcessoNegado';
import { PERMISSIONS } from '../utils/permissions';

const Dashboard = lazy(() => import('../pages/Dashboard'));
const Login = lazy(() => import('../pages/Login'));
const OrdemServicoDetalhes = lazy(() => import('../pages/ordens/OrdemServicoDetalhes'));
const OrdemServicoForm = lazy(() => import('../pages/ordens/OrdemServicoForm'));
const OrdensServico = lazy(() => import('../pages/ordens/OrdensServico'));
const Usuarios = lazy(() => import('../pages/Usuarios'));

function CarregandoPagina() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100">
      <span className="h-10 w-10 animate-spin rounded-full border-4 border-slate-300 border-t-brand-500" />
    </div>
  );
}

function comPermissao(permissao, children) {
  return (
    <RoleGate permission={permissao} fallback={<AcessoNegado />}>
      {children}
    </RoleGate>
  );
}

export default function AppRoutes() {
  return (
    <Suspense fallback={<CarregandoPagina />}>
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/equipe" element={comPermissao(PERMISSIONS.USUARIOS_CRIAR, <Usuarios />)} />
          <Route path="/usuarios" element={<Navigate to="/equipe" replace />} />
          <Route
            path="/os"
            element={comPermissao(PERMISSIONS.OS_VISUALIZAR, <OrdensServico />)}
          />
          <Route
            path="/os/nova"
            element={comPermissao(PERMISSIONS.OS_CRIAR, <OrdemServicoForm />)}
          />
          <Route
            path="/os/:id"
            element={comPermissao(PERMISSIONS.OS_VISUALIZAR, <OrdemServicoDetalhes />)}
          />
          <Route
            path="/os/:id/editar"
            element={comPermissao(PERMISSIONS.OS_EDITAR, <OrdemServicoForm />)}
          />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}