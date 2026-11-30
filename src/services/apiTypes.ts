/** Formatos das respostas da API (espelham a especificação OpenAPI em /api/openapi). */

export type ApiChaveStatus = 'disponivel' | 'emprestada' | 'indisponivel';
export type ApiPerfil = 'aluno' | 'professor' | 'servidor' | 'guarda' | 'admin';

export interface ApiChave {
  id: string;
  codigo: string;
  espaco: string;
  bloco: string | null;
  descricao: string | null;
  status: ApiChaveStatus;
  restrita: boolean;
}

export interface ApiUsuario {
  id: string;
  nome: string;
  email: string;
  matricula: string;
  telefone: string | null;
  perfil: ApiPerfil;
  tipo_id: string | null;
}

export interface ApiPessoa {
  id: string;
  nome: string;
  email: string;
  matricula: string;
}

export interface ApiAutorizacao {
  id: string;
  usuario: ApiPessoa;
  valida_ate: string | null;
  vigente: boolean;
}

export interface ApiEmprestimo {
  id: string;
  usuario: ApiPessoa;
  chave: Pick<ApiChave, 'id' | 'codigo' | 'espaco' | 'bloco'>;
  entregue_por: ApiPessoa | null;
  recebido_por: ApiPessoa | null;
  /** Quem devolveu a chave fisicamente, se identificado (pode ser diferente de `usuario`). */
  devolvido_por: ApiPessoa | null;
  retirada_em: string;
  prazo: string;
  devolvida_em: string | null;
  atrasado: boolean;
  observacao: string | null;
}

export type ApiChaveResumo = Pick<ApiChave, 'id' | 'codigo' | 'espaco' | 'bloco' | 'status' | 'restrita'>;

export interface ApiGrupoChave {
  id: string;
  nome: string;
  descricao: string | null;
  chaves: ApiChaveResumo[];
}

export interface ApiTipoUsuario {
  id: string;
  nome: string;
  descricao: string | null;
  acesso_total: boolean;
  grupos: { id: string; nome: string }[];
  total_usuarios: number;
}

export interface ApiAcessoUsuario {
  tipo: {
    id: string;
    nome: string;
    acesso_total: boolean;
    grupos: { id: string; nome: string; chaves: ApiChaveResumo[] }[];
  } | null;
  autorizacoes: {
    id: string;
    chave: ApiChaveResumo;
    valida_ate: string | null;
    vigente: boolean;
  }[];
}

export interface ApiData<T> {
  data: T;
}
