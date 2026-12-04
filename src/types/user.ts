export type UserType = 'student' | 'professor' | 'staff' | 'guard' | 'admin';

export const USER_TYPE_LABEL: Record<UserType, string> = {
  student: 'Aluno',
  professor: 'Professor',
  staff: 'Servidor',
  guard: 'Guarda',
  admin: 'Administrador',
};

/** Perfis que a própria pessoa pode escolher no cadastro; guardas e admins são cadastrados por um admin. */
export const SIGN_UP_TYPES: UserType[] = ['student', 'professor', 'staff'];

/** Pessoa cadastrada no sistema: quem retira/devolve chaves, o guarda que as entrega e o admin. */
export interface UserRecord {
  id: string;
  name: string;
  email: string;
  type: UserType;
  /** Matrícula (aluno) ou código (professor/servidor). Único entre usuários. */
  registration: string;
  /** Formato (00) 00000-0000; vazio quando não informado. */
  phone: string;
  /** Tipo de usuário criado pelo admin (ex.: "Zelador"); define o acesso às chaves restritas. */
  categoryId: string | null;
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
  /** Tipo de usuário ("" = nenhum). Ausente quando a tela não mexe no tipo (ex.: autocadastro). */
  categoryId?: string;
}
