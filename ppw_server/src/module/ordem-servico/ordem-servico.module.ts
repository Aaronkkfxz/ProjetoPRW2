import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { PrismaModule } from '../../database/prisma.module';
import { AdvanceOrdemServicoHandler } from './application/commands/handlers/advance-ordem-servico.handler';
import { CreateOrdemServicoHandler } from './application/commands/handlers/create-ordem-servico.handler';
import { DeleteOrdemServicoHandler } from './application/commands/handlers/delete-ordem-servico.handler';
import { FaturarOrdemServicoHandler } from './application/commands/handlers/faturar-ordem-servico.handler';
import { ListOrdensServicoHandler } from './application/queries/handlers/list-ordens-servico.handler';

// 1. Importar Controladores
import { CreateOrdemServicoController } from './presentation/create.ordem-servico.controller';
import { DeleteOrdemServicoController } from './presentation/delete.ordem-servico.controller';
import { FindAllOrdemServicoController } from './presentation/findall.ordem-servico.controller';
import { UpdateOrdemServicoController } from './presentation/update.ordem-servico.controller';
// 2. Importar Casos de Uso (Tokens / Interfaces)

import { CRIAR_ORDEM_SERVICO_USE_CASE } from './application/use-case/write/create.ordem-servico.use-case';
import { DELETE_ORDEM_SERVICO_USE_CASE } from './application/use-case/write/delete.ordem-servico.use-case';
import { UPDATE_ORDEM_SERVICO_USE_CASE } from './application/use-case/write/update.ordem-servico.use-case';

// 3. Importar Serviços (Implementações)

import { CriarOrdemServicoService } from './application/service/write/create.ordem-servico.service';
import { DeleteOrdemServicoService } from './application/service/write/delete.ordem-servico.service';
import { UpdateOrdemServicoService } from './application/service/write/update.ordem-servico.service';

// 4. Importar Repositórios (Ports e Adapters)
import { FindAllOrdemServicoService } from './application/service/read/findall.oderm-servico.service';
import { FIND_ALL_ORDEM_SERVICO_USE_CASE } from './application/use-case/read/findall.ticket.use-case';
import { ORDEM_SERVICO_READ_REPOSITORY } from './domain/ports/ordem-servico.read.repository';
import { ORDEM_SERVICO_WRITE_REPOSITORY } from './domain/ports/ordem-servico.write.repository';
import { OrdemServicoPrismaReadRepository } from './infrastructure/adapters/ordem-servico.prisma.read.repository';
import { OrdemServicoPrismaWriteRepository } from './infrastructure/adapters/ordem-servico.prisma.write.repository';

import { FaturarOrdemServicoService } from './application/service/write/faturar.ordem-servico.service';
import { FaturarOrdemServicoController } from './presentation/faturar.ordem-servico.controller';

const ordemServicoControllers = [
  FaturarOrdemServicoController,
  CreateOrdemServicoController,
  FindAllOrdemServicoController,
  UpdateOrdemServicoController,
  DeleteOrdemServicoController,
];

const ordemServicoProviders = [
  CreateOrdemServicoHandler,
  AdvanceOrdemServicoHandler,
  DeleteOrdemServicoHandler,
  FaturarOrdemServicoHandler,
  ListOrdensServicoHandler,

  // Injeção dos Casos de Uso
  {
    provide: CRIAR_ORDEM_SERVICO_USE_CASE,
    useClass: CriarOrdemServicoService,
  },
  {
    provide: UPDATE_ORDEM_SERVICO_USE_CASE,
    useClass: UpdateOrdemServicoService,
  },
  {
    provide: DELETE_ORDEM_SERVICO_USE_CASE,
    useClass: DeleteOrdemServicoService,
  },
  {
    provide: FIND_ALL_ORDEM_SERVICO_USE_CASE,
    useClass: FindAllOrdemServicoService,
  },

  FaturarOrdemServicoService,

  // Injeção dos Repositórios de Banco de Dados
  {
    provide: ORDEM_SERVICO_READ_REPOSITORY,
    useClass: OrdemServicoPrismaReadRepository,
  },
  {
    provide: ORDEM_SERVICO_WRITE_REPOSITORY,
    useClass: OrdemServicoPrismaWriteRepository,
  },
];

@Module({
  imports: [CqrsModule, PrismaModule],
  controllers: [...ordemServicoControllers],
  providers: [...ordemServicoProviders],
})
export class OrdemServicoModule {}
