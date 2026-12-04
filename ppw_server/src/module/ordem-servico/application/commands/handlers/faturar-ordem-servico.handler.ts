import { BadRequestException, Inject } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import {
  ORDEM_SERVICO_WRITE_REPOSITORY,
  OrdemServicoWriteRepository,
} from '../../../domain/ports/ordem-servico.write.repository';
import { FaturarOrdemServicoCommand } from '../faturar-ordem-servico.command';

@CommandHandler(FaturarOrdemServicoCommand)
export class FaturarOrdemServicoHandler implements ICommandHandler<FaturarOrdemServicoCommand, void> {
  constructor(
    @Inject(ORDEM_SERVICO_WRITE_REPOSITORY)
    private readonly repository: OrdemServicoWriteRepository,
  ) {}

  async execute(command: FaturarOrdemServicoCommand): Promise<void> {
    const autorId = 'mecanico-aaron-001';

    try {
      await this.repository.alocarPecaEFaturar(
        command.ordemServicoId,
        command.pecaId,
        command.quantidadeUsada,
        autorId,
      );
    } catch (error) {
      throw new BadRequestException((error as Error).message);
    }
  }
}
