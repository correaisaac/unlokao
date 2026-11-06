# unlokao

Frontend do Unlokao, o sistema de empréstimo das chaves físicas da guarita.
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

O `mix setup` também cria dados fictícios para testar: entre com `admin@unlokao.demo` ou `guarda@unlokao.demo`, senha
`Unlokao@2026`. As demais contas, as chaves e as listas estão no README de `unlokao-api`.

A API só libera CORS para `http://localhost:5173`. Para apontar para outra API, copie `.env.example` para `.env`
e ajuste `VITE_API_URL` (em produção, inclua a origem do front em `CORS_ORIGINS` da API).

### Testando o leitor de QR Code no celular

O navegador só libera a câmera em HTTPS (ou em `localhost`). Com a API rodando no mesmo computador:

```sh
npm run dev:celular        # https://<ip-do-computador>:5173 na rede local
```

Abra o endereço `Network` que o Vite mostrar no celular (na mesma rede Wi-Fi) e aceite o aviso de certificado
(é autoassinado). Nesse modo o front chama a API por `/api` e o Vite repassa para `http://localhost:4000`, então
não precisa mexer no CORS da API.

## Perfis

| Perfil (API) | No front | O que vê |
|---|---|---|
| `admin` | Administrador | Tudo: leitor de QR Code, chaves (cadastro e edição), empréstimos e usuários (inclusive guardas) |
| `guarda` | Guarda | Leitor de QR Code, listagem de chaves (sem editar) e empréstimos; entrega e recebe as chaves |
| `aluno`, `professor`, `servidor` | Usuário comum | **Minha carteirinha**: o próprio QR Code e os próprios empréstimos |

As regras ficam em `src/auth/roles.ts` (níveis), `src/App.tsx` (rotas por nível, com `RequireRole`) e no menu da
`AppShell`. A API aplica as mesmas regras (rotas `guarita` e `admin`), o front só evita mostrar o que daria `403`. Quem pode retirar cada chave é outra regra:
veja [Chaves restritas](#chaves-restritas).

## Fluxo do QR Code

1. O admin cadastra a chave e imprime a etiqueta (QR → `/registro/<id da chave>`), que vai colada na chave ou na porta.
2. Cada pessoa tem um QR de identificação (QR → `/usuarios/<id>`): em **Minha carteirinha**, no celular, ou o PNG
   que o admin baixa no cadastro do usuário.
3. Na guarita, o guarda abre o **Leitor de QR Code** (`/chaves/retirada`) e lê com a câmera (ou com um leitor USB):
   - o QR de cada chave (até 20): as disponíveis entram na lista da retirada; uma chave emprestada, lida primeiro,
     segue para a devolução;
   - o QR da carteirinha (ou digita a matrícula) de quem está retirando ou devolvendo — abre a confirmação, com
     observação na retirada, igual para todas as chaves.
4. O guarda confere e confirma. É tudo ou nada: se uma chave não puder sair, nada é registrado. Cada chave vira um
   empréstimo, com o guarda como quem entregou (ou recebeu), e é devolvida separadamente.

A pessoa que devolve não precisa ser a mesma que retirou (ex: um colega devolve no lugar dela): o leitor sempre
pede o QR Code de quem está ali, então os empréstimos mostram exatamente quem retirou e quem devolveu.

Ler a etiqueta da chave com a câmera do próprio celular (fora do sistema) também funciona: o link abre a mesma
tela de registro (sem o passo da pessoa), depois do login de um guarda ou admin. Na devolução por esse caminho,
sem QR Code de quem está devolvendo, a chave volta a ficar disponível do mesmo jeito.

## Chaves restritas

Por padrão, qualquer pessoa cadastrada pode retirar uma chave. Em **Editar chave**, o admin pode marcar que só quem está
na lista retira, e adicionar pessoas já cadastradas, com uma data de validade opcional. Na confirmação da retirada, quem
não está na lista é avisado e o botão fica bloqueado; a API confere de novo. A devolução não depende da lista.

## Como o frontend usa a API

| Tela | Rota | Endpoints |
|---|---|---|
| Login, sair, esqueci a senha | `/login` | `POST /login`, `POST /logout`, `POST /senha/esqueci` |
| Criar conta | `/cadastro` | `POST /cadastro` (só aluno, professor e servidor), depois `POST /login` |
| Redefinir senha (link do e-mail) | `/redefinir-senha?token=` | `POST /senha/redefinir` |
| Listagem de chaves | `/chaves` | `GET /chaves` (busca, status, bloco, paginação) + `GET /emprestimos?situacao=aberto` para o responsável |
| Cadastro e edição de chave | `/chaves/novo`, `/chaves/:id` | `POST /chaves`, `PATCH /chaves/:id`, `DELETE /chaves/:id` |
| Quem pode retirar (edição da chave) | `/chaves/:id` | `PATCH /chaves/:id` (`restrita`), `GET/POST /chaves/:id/autorizacoes`, `DELETE /chaves/:id/autorizacoes/:id` |
| Leitor de QR Code | `/chaves/retirada` | `GET /chaves/:id`, `GET /usuarios/:id` (câmera com `qr-scanner`, ou leitor USB) |
| Registro de chave (QR) | `/registro/:chaveId` | `GET /chaves/:id`, `GET /usuarios?busca=` (matrícula), `POST /emprestimos/lote` (uma ou mais chaves, com prazo e observação), `POST /emprestimos/:id/devolucao` |
| Minha carteirinha | `/minha-conta` | `GET /me`, `GET /me/emprestimos` (QR Code gerado no navegador) |
| Empréstimos | `/emprestimos` | `GET /emprestimos` (situação, chave, usuário), `GET /emprestimos/:id`, `POST /emprestimos/:id/devolucao` |
| Usuários | `/usuarios`, `/usuarios/novo`, `/usuarios/:id` | `GET/POST /usuarios`, `GET/PATCH/DELETE /usuarios/:id` |
| Configurações | `/configuracoes` | `GET /me`, `PUT /me/senha`, `GET /health` |

A tela de Empréstimos abre no histórico completo (`situacao=todos`), do mais recente para o mais antigo. Os filtros ficam
na URL (`?situacao=aberto`, `?chave=<id>` ou `?usuario=<id>`): o botão de histórico na lista de chaves e o atalho de
empréstimos na lista de usuários abrem a tela já filtrada.

O código de acesso fica em `src/services/` (um serviço por assunto, todos sobre `apiClient.ts`). A sessão (token) fica em
`src/auth/session.ts`: `sessionStorage`, ou `localStorage` quando "Lembrar-me" está marcado. Um `401` da API limpa a sessão e
volta para o login.

Os QR Codes (etiqueta da chave, carteirinha, "Imprimir Etiqueta" e "Baixar PNG") são gerados no navegador, em
`src/services/qrService.ts`: a API não tem endpoint de QR Code e não precisa ter.
