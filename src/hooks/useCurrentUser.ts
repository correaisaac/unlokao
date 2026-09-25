export interface CurrentUser {
  name: string;
  role: string;
}

/** Placeholder: trocar pelo usuário autenticado quando a sessão estiver conectada ao backend. */
export function useCurrentUser(): CurrentUser {
  return { name: 'Marcos Alves', role: 'Administrador' };
}
