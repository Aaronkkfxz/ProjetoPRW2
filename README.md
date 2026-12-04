# Gestão de Ordens de Serviço — Oficina Mecânica

## Sobre o Projeto

Este projeto consiste em um sistema de gerenciamento de ordens de serviço para oficinas mecânicas. A aplicação permite acompanhar as etapas de atendimento dos veículos, desde a abertura da ordem de serviço até a conclusão e entrega.

A arquitetura utiliza **Next.js** no front-end, **NestJS** no back-end e **PostgreSQL** para armazenamento dos dados, com o **Prisma ORM** como ferramenta de acesso ao banco de dados.

Entre os principais recursos e conceitos trabalhados no projeto, destacam-se:

- **Fluxo de status:** representação das etapas do ciclo de vida de uma Ordem de Serviço (O.S.). O `PATCH` persiste o status enviado sem aplicar novas regras de transição; o faturamento possui sua própria pré-condição de negócio.
- **Transações ACID:** utilização de transações do Prisma nas operações de faturamento e baixa de peças, buscando manter a consistência dos dados e permitir o rollback em caso de falhas.
- **Trilha de Auditoria (Audit Log):** o faturamento registra a transição para `CONCLUIDO` no histórico dentro da mesma transação da baixa de estoque.
- **Monitoramento de erros (GlitchTip/Sentry):** integração para captura e acompanhamento de exceções e falhas da aplicação.
- **Docker:** utilização de containers para executar a infraestrutura de monitoramento localmente.

---

## Máquina de Estados Finitos (FSM)

O diagrama representa o fluxo de trabalho previsto para a oficina e as etapas pelas quais uma Ordem de Serviço pode passar.

O diagrama abaixo apresenta as transições previstas, desde a abertura do atendimento até a entrega do veículo.

```mermaid
stateDiagram-v2
    [*] --> ABERTURA_DIAGNOSTICO : Nova O.S. aberta

    ABERTURA_DIAGNOSTICO --> AGUARDANDO_APROVACAO : Diagnostico preenchido

    AGUARDANDO_APROVACAO --> AGUARDANDO_PECAS : Cliente aprova e faltam pecas
    AGUARDANDO_APROVACAO --> EXECUCAO_TRABALHO : Cliente aprova e pecas disponiveis

    AGUARDANDO_PECAS --> EXECUCAO_TRABALHO : Pecas recebidas e alocadas

    EXECUCAO_TRABALHO --> CONCLUIDO : Faturamento e baixa de estoque

    CONCLUIDO --> ENTREGUE : Veiculo retirado pelo cliente

    ENTREGUE --> [*]
```

> **Comportamento implementado:** o `PATCH /ordem-servico/:id` persiste o status recebido, mas não valida se a transição é adjacente no diagrama. O faturamento é uma exceção com regra própria: só aceita uma O.S. em `EXECUCAO_TRABALHO`.

---

## CQRS no módulo Ordem de Serviço

### Objetivo e responsabilidades

CQRS separa o fluxo de escrita do fluxo de leitura da Ordem de Serviço, deixando explícita a intenção de cada operação. Commands alteram o estado por meio de Handlers e do repositório de escrita; Queries consultam os dados e os projetam em um `OrdemServicoReadDto` voltado às telas. Os dois fluxos usam a persistência Prisma/PostgreSQL existente; não foi introduzido Event Sourcing.

No NestJS, `CommandBus` encaminha cada Command ao seu CommandHandler registrado, e `QueryBus` encaminha cada Query ao seu QueryHandler. Os Handlers coordenam a operação e usam os ports de repositório do domínio; os adapters Prisma implementam esses ports. O módulo importa `CqrsModule` e registra os Handlers, Controllers e providers dos repositórios.

O backend mantém a entidade e os Value Objects no domínio. O QueryHandler transforma entidades em Read DTOs por meio de `OrdemServicoReadMapper`; o frontend não importa entidades do ORM. Os tipos TypeScript do frontend descrevem os contratos HTTP de forma separada, mas não são compartilhados por um pacote de código entre as duas aplicações.

### Estrutura implementada

```text
ppw_server/src/module/ordem-servico/
├── application/
│   ├── commands/
│   │   ├── advance-ordem-servico.command.ts
│   │   ├── create-ordem-servico.command.ts
│   │   ├── delete-ordem-servico.command.ts
│   │   ├── faturar-ordem-servico.command.ts
│   │   └── handlers/
│   │       ├── advance-ordem-servico.handler.ts
│   │       ├── advance-ordem-servico.handler.spec.ts
│   │       ├── create-ordem-servico.handler.ts
│   │       ├── create-ordem-servico.handler.spec.ts
│   │       ├── delete-ordem-servico.handler.ts
│   │       ├── delete-ordem-servico.handler.spec.ts
│   │       ├── faturar-ordem-servico.handler.ts
│   │       └── faturar-ordem-servico.handler.spec.ts
│   ├── queries/
│   │   ├── list-ordens-servico.query.ts
│   │   ├── ordem-servico-read.mapper.ts
│   │   └── handlers/
│   │       ├── list-ordens-servico.handler.ts
│   │       └── list-ordens-servico.handler.spec.ts
│   └── dto/
│       ├── ordem-servico.dto.request.ts
│       └── ordem-servico-read.dto.ts
├── domain/
│   ├── entity/ordem-servico.entity.ts
│   ├── ports/ordem-servico.read.repository.ts
│   ├── ports/ordem-servico.write.repository.ts
│   └── value-objects/
│       ├── prioridade.value.object.ts
│       └── status.value.object.ts
├── infrastructure/
│   ├── adapters/
│   │   ├── ordem-servico.prisma.read.repository.ts
│   │   ├── ordem-servico.prisma.write.repository.ts
│   │   └── ordem-servico.prisma.billing.integration.spec.ts
│   └── mappers/ordem-servico.mappers.ts
├── presentation/
│   ├── create.ordem-servico.controller.ts
│   ├── delete.ordem-servico.controller.ts
│   ├── faturar.ordem-servico.controller.ts
│   ├── findall.ordem-servico.controller.ts
│   └── update.ordem-servico.controller.ts
└── ordem-servico.module.ts
```

`application/commands` contém os Commands e seus Handlers de criação, atualização, exclusão e faturamento. `application/queries` contém a Query de listagem, seu Handler e o mapper de leitura. `application/dto` contém o request de escrita e o Read DTO. `domain` define entidade, Value Objects e ports. `infrastructure` implementa os repositórios Prisma e os mappers de persistência. `presentation` expõe as rotas HTTP; `ordem-servico.module.ts` registra e conecta esses componentes.

No Next.js, a implementação está organizada assim:

```text
ppw_client/src/features/ordem-servico/
├── api/
│   ├── fetch.ordem-servico.ts
│   ├── ordem-servico.action.ts
│   └── ordem-servico-api-url.ts
├── components/
│   ├── OrdemServico.tsx
│   ├── OrdemServicoCreateDialog.tsx
│   └── ordem-servico-columns.tsx
├── schema/ordem-servico.schema.ts
└── type/
    ├── ordem-servico-command.type.ts
    ├── ordem-servico-read.dto.ts
    ├── ordem-servico.shared.type.ts
    └── ordem-servico.type.ts
```

`api/ordem-servico.action.ts` contém as Server Actions; `api/fetch.ordem-servico.ts` faz a consulta da página `ppw_client/src/app/ordem-servico/page.tsx`; `api/ordem-servico-api-url.ts` centraliza a URL, usando `NEXT_PUBLIC_API_URL` ou `http://localhost:3001`. Os contratos de escrita ficam em `type/ordem-servico-command.type.ts`, a projeção de leitura em `type/ordem-servico-read.dto.ts`, e status, prioridade e item de orçamento em `type/ordem-servico.shared.type.ts`. O schema do formulário fica em `schema/ordem-servico.schema.ts`. O cartão de edição usado pela tela está em `ppw_client/src/components/cards/OrdemServicoCard.tsx`.

### Fluxo de escrita (Commands)

```mermaid
flowchart LR
    UI["Next.js: formulário/cartão<br/>criação e atualização"] --> SA["ordem-servico.action.ts<br/>Server Action"]
    SA --> HTTP["NestJS HTTP Controller"]
    HTTP --> CB["CommandBus"]
    CB -->|CreateOrdemServicoCommand| CREATE["CreateOrdemServicoHandler"]
    CB -->|AdvanceOrdemServicoCommand| ADVANCE["AdvanceOrdemServicoHandler"]
    CB -->|DeleteOrdemServicoCommand| DELETE["DeleteOrdemServicoHandler"]
    CB -->|FaturarOrdemServicoCommand| BILL["FaturarOrdemServicoHandler"]

    CREATE --> WRITE_PORT["Write repository port"]
    DELETE --> WRITE_PORT
    BILL --> WRITE_PORT

    ADVANCE -->|findOrdemServicoById(id)| READ_PORT["Read repository port<br/>consulta interna, sem Query independente"]
    READ_PORT --> READ_ADAPTER["OrdemServicoPrismaReadRepository"]
    READ_ADAPTER -->|findUnique + histórico| DB[("PostgreSQL via Prisma")]
    DB --> READ_ADAPTER
    READ_ADAPTER -->|OrdemServicoEntity| ADVANCE
    ADVANCE --> VALIDATE["Verificar existência;<br/>validar/aplicar campos do Command"]
    VALIDATE --> WRITE_PORT

    WRITE_PORT --> WRITE_ADAPTER["OrdemServicoPrismaWriteRepository"]
    WRITE_ADAPTER --> DB
```

O módulo também registra Controllers e Handlers para `DELETE` e faturamento. A Server Action de exclusão existe, mas o botão de exclusão da interface continua desconectado dela. A rota e a Server Action de faturamento existem, porém o cartão bloqueia o avanço para `CONCLUIDO` e não chama essa Action enquanto não houver uma integração de consulta/seleção de peças.

Na atualização, o `AdvanceOrdemServicoHandler` primeiro carrega a O.S. pelo repositório de leitura e depois persiste os campos fornecidos pelo repositório de escrita.

Exemplos dos contratos HTTP:

**Criar O.S. — `POST /ordem-servico`**

```json
{
  "cliente": "Ana Souza",
  "veiculo": "Veículo exemplo",
  "problemaRelatado": "Ruído na suspensão dianteira",
  "prioridade": "MEDIA"
}
```

O `CreateOrdemServicoHandler` cria a entidade e o repositório retorna o ID. O Controller responde com esse ID como texto puro (`string`), não como objeto JSON. A Server Action lê o corpo como texto e revalida as páginas após sucesso.

**Atualizar status/dados — `PATCH /ordem-servico/:id`**

```json
{
  "status": "AGUARDANDO_APROVACAO",
  "diagnosticoMecanico": "Diagnóstico registrado"
}
```

O `AdvanceOrdemServicoHandler` carrega a entidade, aplica os campos fornecidos (`status`, `diagnosticoMecanico` e/ou `itensOrcamento`) e persiste pelo repositório de escrita. O Command retorna `void`. O status enviado é persistido, sem novas regras de transição da FSM.

**Excluir O.S. — `DELETE /ordem-servico/:id`**

O `DeleteOrdemServicoHandler` delega a exclusão ao repositório e retorna `void`. A Server Action correspondente existe, mas a interface não a invoca.

**Faturar O.S. — `POST /ordem-servico/:id/faturar`**

```json
{
  "pecaId": "id-real-da-peca",
  "quantidadeUsada": 2
}
```

O `FaturarOrdemServicoHandler` retorna `void`; após executar o Command, o Controller responde com um objeto de sucesso e mensagem. O backend só permite faturar quando o status é `EXECUCAO_TRABALHO`, exige quantidade inteira positiva e estoque suficiente, e impede faturamento duplicado.

### Fluxo de leitura (Query)

A listagem é feita pelo Server Component da página por meio de `fetchOrdensServico()` — não por uma Server Action. A função usa `GET /ordem-servico` com `cache: 'no-store'`.

```mermaid
sequenceDiagram
    participant Page as Next.js Server Component
    participant Fetch as fetchOrdensServico()
    participant Controller as FindAllOrdemServicoController
    participant Bus as QueryBus
    participant Handler as ListOrdensServicoHandler
    participant Repo as Read repository / adapter Prisma
    participant DB as PostgreSQL

    Page->>Fetch: solicitar lista
    Fetch->>Controller: GET /ordem-servico
    Controller->>Bus: execute(ListOrdensServicoQuery)
    Bus->>Handler: encaminhar Query
    Handler->>Repo: findOrdemServicoAll()
    Repo->>DB: findMany + histórico ordenado por timestamp
    DB-->>Repo: dados persistidos
    Repo-->>Handler: entidades
    Handler->>Handler: OrdemServicoReadMapper.toDto()
    Handler-->>Bus: OrdemServicoReadDto[]
    Bus-->>Controller: projeções
    Controller-->>Fetch: resposta JSON
    Fetch-->>Page: OrdemServicoReadDto[]
```

`ListOrdensServicoHandler` não altera dados: consulta o repositório de leitura e mapeia as entidades para `OrdemServicoReadDto[]`. A projeção contém os campos usados pela interface — dados principais da O.S., diagnóstico, itens do orçamento, prioridade, status e histórico. O timestamp `Date` do backend é serializado como string ISO no JSON recebido pelo Next.js.

### Regras e limitações documentadas

- O faturamento executa uma transação Prisma que inclui a mudança de status para `CONCLUIDO`, a baixa condicional do estoque e a criação do histórico. Uma falha em qualquer etapa provoca rollback. A interface mantém o faturamento bloqueado porque não existe, neste fluxo, uma consulta de peças que permita selecionar um `pecaId` real e uma quantidade.
- O schema Prisma guarda `itensOrcamento` como JSON (`descricao` e `valor`) e não define relacionamento entre `OrdemServico` e `PecaEstoque`. O ID da peça usado no faturamento não é obtido do orçamento.
- A suíte de integração PostgreSQL está preparada em `infrastructure/adapters/ordem-servico.prisma.billing.integration.spec.ts` e usa `ORDENS_SERVICO_TEST_DATABASE_URL`, com uma verificação para banco de teste. Ela não foi executada na validação desta refatoração porque não havia um banco PostgreSQL descartável disponível.
- O ESLint do frontend mantém problemas preexistentes em `ppw_client/eslint.config.mjs`: `prettierRecommended` e `tseslint` são referenciados sem definição/importação nessa configuração. A configuração não foi alterada nesta etapa.

---

## Diagrama Entidade-Relacionamento (DER)

O modelo de dados organiza as principais entidades utilizadas pelo sistema: Ordens de Serviço, Histórico de alterações e Peças em Estoque.

```mermaid
erDiagram
    ORDEM_SERVICO {
        String id PK "UUID"
        String cliente
        String veiculo
        String problemaRelatado
        String diagnosticoMecanico "Nullable"
        Json itensOrcamento "Nullable"
        Enum prioridade "BAIXA, MEDIA, ALTA"
        Enum status "FSM: 6 estados"
        DateTime created_at
        DateTime updated_at "Nullable"
        DateTime deleted_at "Nullable"
    }

    HISTORICO_OS {
        String id PK "UUID"
        String id_registro FK "Referencia a OrdemServico"
        Enum estado_anterior
        Enum novo_estado
        String autor_id "Mecanico ou sistema"
        String justificativa
        DateTime timestamp
    }

    PECA_ESTOQUE {
        String id PK "UUID"
        String nome
        Int quantidade "Default: 0"
        Float preco
    }

    ORDEM_SERVICO ||--o{ HISTORICO_OS : possui
```

`itensOrcamento` é JSON e não há uma relação Prisma direta entre `OrdemServico` e `PecaEstoque`; a operação de faturamento recebe o ID da peça separadamente.

---

## Como Executar o Projeto

O projeto está organizado em duas aplicações principais:

| Diretório | Aplicação | Tecnologia |
|---|---|---|
| `ppw_client` | Front-end | Next.js |
| `ppw_server` | Back-end | NestJS |

Além dessas aplicações, o projeto utiliza Docker para executar a infraestrutura de monitoramento de erros.

### Pré-requisitos

Antes de iniciar, é necessário possuir:

- **Node.js:** versão 18 ou superior.
- **npm:** gerenciador de pacotes do Node.js.
- **Docker e Docker Compose:** para executar o GlitchTip.
- **VPN da instituição:** necessária para acessar o banco de dados PostgreSQL disponibilizado pela faculdade.

### 1. Configuração das variáveis de ambiente

Por questões de segurança, o arquivo `.env` contendo as credenciais reais do banco de dados não está disponível no repositório.

Para configurar o acesso, crie um arquivo chamado `.env` na raiz da aplicação `ppw_server` e adicione a variável de conexão:

```env
DATABASE_URL="postgresql://usuario:senha@10.x.x.x:5432/postgres?schema=bi304128x"
```

Substitua os valores de usuário, senha e endereço pelos dados de acesso fornecidos pela instituição.

**Importante:** não compartilhe ou versione o arquivo `.env` com credenciais reais.

### 2. Inicialização do GlitchTip com Docker

O GlitchTip é utilizado para centralizar o monitoramento e a visualização dos erros da aplicação.

Na raiz do projeto, no diretório em que está localizado o arquivo `docker-compose.yml`, execute:

```bash
docker compose up -d
```

Após a inicialização:

1. Acesse o painel em `http://localhost:8000`.
2. Crie uma conta de acesso.
3. Configure uma organização e um projeto para o Next.js.
4. Copie a chave DSN disponibilizada pela plataforma.
5. Na raiz da aplicação `ppw_client`, crie o arquivo `.env.local`.

Adicione a seguinte variável, substituindo o endereço pelo DSN gerado no painel:

```env
NEXT_PUBLIC_SENTRY_DSN=http://suachaveaqui@localhost:8000/1
```

### 3. Inicialização do Back-end (NestJS)

Abra um terminal e acesse o diretório do servidor:

```bash
cd ppw_server
```

Instale as dependências e gere o cliente do Prisma:

```bash
npm install
npx prisma generate
```

Em seguida, inicie o servidor:

```bash
npm run start:dev
```

O servidor NestJS será iniciado na porta definida em sua configuração.

### 4. Inicialização do Front-end (Next.js)

Abra um segundo terminal e acesse o diretório do cliente:

```bash
cd ppw_client
```

Instale as dependências:

```bash
npm install
```

Inicie a aplicação:

```bash
npm run dev
```

Após a inicialização, acesse:

`http://localhost:3000`

---

## Testando a Captura de Erros

A aplicação possui um painel de testes para verificar a integração com o GlitchTip.

Na tela principal de Ordens de Serviço, acesse:

`http://localhost:3000`

Role até o final da página para localizar o **Painel de Testes — GlitchTip**.

O painel disponibiliza duas opções:

**1. Forçar erro Client-Side**

Dispara um erro relacionado à renderização da interface, permitindo verificar o comportamento do `error.tsx` e o envio do evento ao serviço de monitoramento.

**2. Forçar erro assíncrono**

Simula uma falha durante a execução de uma operação assíncrona. A captura é realizada explicitamente por meio de `Sentry.captureException()`, permitindo registrar erros que não são tratados automaticamente pelos Error Boundaries.

Após realizar os testes, acesse o painel do GlitchTip:

`http://localhost:8000/issues`

Verifique se os eventos foram registrados e se as informações de diagnóstico, como o *stack trace*, estão disponíveis.

---

## Tecnologias Utilizadas

| Tecnologia | Utilização |
|---|---|
| Next.js | Desenvolvimento do front-end |
| NestJS | Desenvolvimento do back-end |
| TypeScript | Linguagem de programação |
| PostgreSQL | Banco de dados relacional |
| Prisma ORM | Mapeamento e acesso aos dados |
| Docker | Execução da infraestrutura de monitoramento |
| GlitchTip | Monitoramento e registro de erros |
| Sentry SDK | Captura e envio de exceções |

---

**Projeto acadêmico desenvolvido para a disciplina de PRW2.**