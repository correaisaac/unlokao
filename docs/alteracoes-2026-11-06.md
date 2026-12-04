# Alterações de 06/11/2026

**Responsável:** Andrey Pontes

Registro do que foi feito no Unlokao nesta data, nos repositórios `unlokao` (front) e `unlokao-api` (API).
Tudo está na branch `feature/fazer-o-sistema-de-qr-code-funcionar`.

## Pessoas adicionadas

São pessoas fictícias, criadas pelo seed para desenvolvimento e apresentação. A senha e as instruções estão no README de
`unlokao-api`.

| Nome | Perfil | Matrícula | Chaves restritas que pode retirar |
|---|---|---|---|
| Renata Moura | Admin | `ADM-001` | Nenhuma |
| Gilberto Souza | Guarda | `GRD-001` | Nenhuma |
| Helena Prado | Professora | `PROF-1001` | `LAB-101` |
| Marcos Lima | Professor | `PROF-1002` | `LAB-204` |
| Carla Nunes | Servidora | `SERV-2001` | `LAB-101`, `ALM-01` |
| Ana Beatriz Rocha | Aluna | `20230001` | `LAB-101`, com data de validade |
| Bruno Tavares | Aluno | `20230002` | Nenhuma: a autorização em `LAB-204` venceu |
| Diego Alves | Aluno | `20230003` | Nenhuma |

## Chaves adicionadas

Também são fictícias e criadas pelo seed.

| Chave | Espaço | Bloco | Acesso |
|---|---|---|---|
| `SALA-101` | Sala de Aula 101 | A | Livre |
| `SALA-102` | Sala de Aula 102 | A | Livre |
| `AUD-01` | Auditório Central | A | Livre |
| `LAB-101` | Laboratório de Redes | B | Restrita |
| `LAB-204` | Laboratório de Química | C | Restrita |
| `ALM-01` | Almoxarifado | A | Restrita |

## O que foi feito

### Cadastro, retirada e histórico

- **Tela de cadastro:** a pessoa cria a própria conta em `/cadastro` e já entra na carteirinha. Só aluno, professor e
  servidor podem se cadastrar assim, com limite de 5 cadastros por hora por IP.
- **Retirada de várias chaves:** o guarda lê até 20 chaves para a mesma pessoa. Se uma não puder sair, nada é registrado.
- **Histórico direto:** a tela de Empréstimos abre com todo o histórico, e cada chave da listagem tem um botão de
  histórico. A tabela agora mostra quem retirou e, separadamente, quem entregou e quem recebeu.
- **Merge com a branch remota:** juntamos os commits de `correaisaac` de 16/10 (quem devolveu a chave, prazo padrão fixo,
  câmera única no leitor e tela "Meus empréstimos").

| Repositório | Funcionalidades | Merge |
|---|---|---|
| `unlokao` | `7ef571c` | `92e1fd6` |
| `unlokao-api` | `9e7b63f` | `3bd35a8` |

### Lista de autorização e seed

- **Lista de quem pode retirar:** o admin marca a chave como restrita e adiciona pessoas já cadastradas, com data de
  validade opcional. Quem não está na lista é barrado na tela e pela API. A regra vale também para guarda e admin, e não
  se aplica à devolução.
- **Seed de demonstração:** o `mix setup` cria as pessoas, as chaves e as listas acima, só em ambiente de desenvolvimento.
  Rodar de novo não duplica nada.

### Só na máquina local

- Removido o `.env.local`, que fazia todo QR Code apontar para uma imagem de teste. O arquivo é ignorado pelo Git.

Quem já tem o projeto clonado precisa rodar `mix ecto.migrate` e `mix run priv/repo/seeds.exs` em `unlokao-api`.

## Pontos em aberto

- O cadastro é aberto e não confirma o e-mail, então alguém pode criar uma conta com nome e matrícula de outra pessoa.
- A validade das autorizações é contada em UTC: ela termina às 21h do último dia, no horário de Brasília.
- A leitura pela câmera ainda precisa ser testada com um aparelho real. Os testes usaram o campo de texto do leitor USB.
