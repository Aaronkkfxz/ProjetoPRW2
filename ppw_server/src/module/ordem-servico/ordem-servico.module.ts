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
// 4. Importar Repositórios (Ports e Adapters)
import { ORDEM_SERVICO_READ_REPOSITORY } from './domain/ports/ordem-servico.read.repository';
import { ORDEM_SERVICO_WRITE_REPOSITORY } from './domain/ports/ordem-servico.write.repository';
import { OrdemServicoPrismaReadRepository } from './infrastructure/adapters/ordem-servico.prisma.read.repository';
import { OrdemServicoPrismaWriteRepository } from './infrastructure/adapters/ordem-servico.prisma.write.repository';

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
