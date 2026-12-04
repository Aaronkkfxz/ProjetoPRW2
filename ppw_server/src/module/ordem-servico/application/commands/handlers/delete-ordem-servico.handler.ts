import { Inject } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import {
  ORDEM_SERVICO_WRITE_REPOSITORY,
  OrdemServicoWriteRepository,
} from '../../../domain/ports/ordem-servico.write.repository';
import { DeleteOrdemServicoCommand } from '../delete-ordem-servico.command';

@CommandHandler(DeleteOrdemServicoCommand)
export class DeleteOrdemServicoHandler implements ICommandHandler<DeleteOrdemServicoCommand, void> {
  constructor(
    @Inject(ORDEM_SERVICO_WRITE_REPOSITORY)
    private readonly repository: OrdemServicoWriteRepository,
  ) {}

  async execute({ id }: DeleteOrdemServicoCommand): Promise<void> {
    await this.repository.deleteOrdemServico(id);
  }
}
