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

export interface ApiData<T> {
  data: T;
}
