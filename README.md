# unlokao

Frontend do UniKey/Unlokao, o sistema de empréstimo das chaves físicas da guarita.
React + TypeScript + Vite, consumindo a API em [`unlokao-api`](../unlokao-api) (Elixir/Phoenix + PostgreSQL).

## Rodando localmente

1. **API** (veja o README de `unlokao-api`; a branch `develop` já inclui empréstimos, CORS e a documentação Swagger):

   ```sh
   docker compose up -d       # Postgres
   ADMIN_EMAIL=admin@universidade.edu.br ADMIN_SENHA=uma-senha-forte mix setup
   mix phx.server             # http://localhost:4000/api  (docs em /api/docs)
   ```

2. **Frontend**:

   ```sh
   npm install
   npm run dev                # http://localhost:5173
   npm run build              # checagem de tipos + build de produção
   ```

Entre com o e-mail e a senha do admin criados no `mix setup`. Só contas com perfil `admin` acessam o sistema.

A API só libera CORS para `http://localhost:5173`. Para apontar para outra API, copie `.env.example` para `.env`
e ajuste `VITE_API_URL` (em produção, inclua a origem do front em `CORS_ORIGINS` da API).

## Como o frontend usa a API

| Tela | Rota | Endpoints |
|---|---|---|
| Login, sair, esqueci a senha | `/login` | `POST /login`, `POST /logout`, `POST /senha/esqueci` |
| Redefinir senha (link do e-mail) | `/redefinir-senha?token=` | `POST /senha/redefinir` |
| Listagem de chaves | `/chaves` | `GET /chaves` (busca, status, bloco, paginação) + `GET /emprestimos?situacao=aberto` para o responsável |
| Cadastro e edição de chave | `/chaves/novo`, `/chaves/:id` | `POST /chaves`, `PATCH /chaves/:id`, `DELETE /chaves/:id` |
| Registro de chave (QR) | `/registro/:chaveId` | `GET /chaves/:id`, `GET /usuarios?busca=` (matrícula), `POST /emprestimos` (com prazo e observação), `POST /emprestimos/:id/devolucao` |
| Empréstimos | `/emprestimos` | `GET /emprestimos` (situação, chave, usuário), `GET /emprestimos/:id`, `POST /emprestimos/:id/devolucao` |
| Usuários | `/usuarios`, `/usuarios/novo`, `/usuarios/:id` | `GET/POST /usuarios`, `GET/PATCH/DELETE /usuarios/:id` |
| Configurações | `/configuracoes` | `GET /me`, `PUT /me/senha`, `GET /health` |

Os filtros da tela de Empréstimos ficam na URL (`?situacao=todos&chave=<id>` ou `&usuario=<id>`): o "Ver histórico" do menu da chave e o atalho
de empréstimos na lista de usuários abrem a tela já filtrada.

O código de acesso fica em `src/services/` (um serviço por assunto, todos sobre `apiClient.ts`). A sessão (token) fica em
`src/auth/session.ts`: `sessionStorage`, ou `localStorage` quando "Lembrar-me" está marcado. Um `401` da API limpa a sessão e
volta para o login.

## Ainda com placeholder

- QR Code (imagem, "Imprimir Etiqueta" e "Baixar PNG"): `src/services/qrService.ts`. A API não tem endpoint de QR Code.
- `GET /me/emprestimos` (empréstimos do próprio usuário logado) não é usado: o admin da guarita não pega chave em nome próprio.
