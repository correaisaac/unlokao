export type UserType = 'student' | 'professor' | 'staff';

export const USER_TYPE_LABEL: Record<UserType, string> = {
  student: 'Aluno',
  professor: 'Professor',
  staff: 'Funcionário',
};

/** Pessoa que pode retirar e devolver chaves (não é a conta de login da guarita). */
export interface UserRecord {
  id: string;
  name: string;
  type: UserType;
  /** Matrícula (aluno) ou código (professor/funcionário). Único entre usuários. */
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
  type: UserType;
  registration: string;
  phone: string;
}
