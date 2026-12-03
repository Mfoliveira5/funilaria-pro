import { useAuth } from '../../hooks/useAuth';
import { hasPermission } from '../../utils/permissions';

export default function RoleGate({ permission, roles, fallback = null, children }) {
  const { role } = useAuth();

  const perfilPermitido = roles ? roles.includes(role) : true;
  const permissaoPermitida = permission ? hasPermission(role, permission) : true;

  if (!perfilPermitido || !permissaoPermitida) return fallback;
  return children;
}