export type UserType = 'student' | 'professor' | 'staff' | 'admin';

export const USER_TYPE_LABEL: Record<UserType, string> = {
  student: 'Aluno',
  professor: 'Professor',
  staff: 'Servidor',
  admin: 'Administrador',
};

/** Pessoa cadastrada no sistema: quem retira/devolve chaves e também quem pode entrar (admin). */
export interface UserRecord {
  id: string;
  name: string;
  email: string;
  type: UserType;
  /** Matrícula (aluno) ou código (professor/servidor). Único entre usuários. */
  registration: string;
  /** Formato (00) 00000-0000; vazio quando não informado. */
  phone: string;
}

export interface UserListFilters {
  search: string;
  type: UserType | '';
  page: number;
  pageSize: number;
}

export interface UserFormValues {
  name: string;
  email: string;
  type: UserType;
  registration: string;
  phone: string;
  /** Só no cadastro: a API não troca a senha pela edição do usuário. */
  password: string;
}
