import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { Inject, InternalServerErrorException } from '@nestjs/common';
import { OrdemServicoEntity } from '../../../domain/entity/ordem-servico.entity';
import {
  ORDEM_SERVICO_WRITE_REPOSITORY,
  OrdemServicoWriteRepository,
} from '../../../domain/ports/ordem-servico.write.repository';
import { CreateOrdemServicoCommand } from '../create-ordem-servico.command';

@CommandHandler(CreateOrdemServicoCommand)
export class CreateOrdemServicoHandler implements ICommandHandler<CreateOrdemServicoCommand, string> {
  constructor(
    @Inject(ORDEM_SERVICO_WRITE_REPOSITORY)
    private readonly repository: OrdemServicoWriteRepository,
  ) {}

  async execute({ input }: CreateOrdemServicoCommand): Promise<string> {
    const entity = OrdemServicoEntity.criarNova(
      input.id ?? '',
      input.cliente,
      input.veiculo,
      input.problemaRelatado,
      input.prioridade ?? 'BAIXA',
    );
    const createdId = await this.repository.criarOrdemServico(entity);

    if (!createdId) {
      throw new InternalServerErrorException('Erro ao criar a Ordem de Serviço na base de dados.');
    }

    return createdId;
  }
}
