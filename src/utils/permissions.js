export const ROLES = {
  ADMIN: 'admin',
  FUNCIONARIO: 'funcionario',
};

export const ROLE_LABELS = {
  [ROLES.ADMIN]: 'Administrador',
  [ROLES.FUNCIONARIO]: 'Funcionário',
};

export const PERMISSIONS = {
  CLIENTES_VISUALIZAR: 'clientes:visualizar',
  CLIENTES_EDITAR: 'clientes:editar',
  VEICULOS_VISUALIZAR: 'veiculos:visualizar',
  VEICULOS_EDITAR: 'veiculos:editar',
  OS_VISUALIZAR: 'os:visualizar',
  OS_CRIAR: 'os:criar',
  OS_EDITAR: 'os:editar',
  OS_EXCLUIR: 'os:excluir',
  CHECKLIST_EDITAR: 'checklist:editar',
  FOTOS_GERENCIAR: 'fotos:gerenciar',
  VALORES_VISUALIZAR: 'valores:visualizar',
  USUARIOS_CRIAR: 'usuarios:criar',
  REGISTROS_EXCLUIR: 'registros:excluir',
};

const permissoesFuncionario = [
  PERMISSIONS.CLIENTES_VISUALIZAR,
  PERMISSIONS.CLIENTES_EDITAR,
  PERMISSIONS.VEICULOS_VISUALIZAR,
  PERMISSIONS.VEICULOS_EDITAR,
  PERMISSIONS.OS_VISUALIZAR,
  PERMISSIONS.OS_CRIAR,
  PERMISSIONS.OS_EDITAR,
  PERMISSIONS.CHECKLIST_EDITAR,
  PERMISSIONS.FOTOS_GERENCIAR,
];

const permissoesPorPerfil = {
  [ROLES.ADMIN]: Object.values(PERMISSIONS),
  [ROLES.FUNCIONARIO]: permissoesFuncionario,
};

export function normalizeRole(role) {
  if (role === 'administrador') return ROLES.ADMIN;
  if (role === 'funcionário') return ROLES.FUNCIONARIO;
  return role || null;
}

// app_metadata só pode ser alterado por uma chave service_role/backend.
// Não use user_metadata para autorização, pois o próprio usuário pode editá-lo.
// Se nenhum papel for definido, o usuário entra como funcionário para não travar o uso.
export function getUserRole(user) {
  return normalizeRole(user?.app_metadata?.role) || ROLES.FUNCIONARIO;
}

export function hasPermission(role, permission) {
  const perfil = normalizeRole(role) || ROLES.FUNCIONARIO;
  if (perfil === ROLES.ADMIN) return true;
  return permissoesPorPerfil[perfil]?.includes(permission) ?? false;
}

export function getPermissions(role) {
  const perfil = normalizeRole(role) || ROLES.FUNCIONARIO;
  return permissoesPorPerfil[perfil] ?? permissoesFuncionario;
}