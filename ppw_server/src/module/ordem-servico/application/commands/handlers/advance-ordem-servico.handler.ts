import { Inject, NotFoundException } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import {
  ORDEM_SERVICO_READ_REPOSITORY,
  OrdemServicoReadRepository,
} from '../../../domain/ports/ordem-servico.read.repository';
import {
  ORDEM_SERVICO_WRITE_REPOSITORY,
  OrdemServicoWriteRepository,
} from '../../../domain/ports/ordem-servico.write.repository';
import { Status } from '../../../domain/value-objects/status.value.object';
import { AdvanceOrdemServicoCommand } from '../advance-ordem-servico.command';

@CommandHandler(AdvanceOrdemServicoCommand)
export class AdvanceOrdemServicoHandler implements ICommandHandler<AdvanceOrdemServicoCommand, void> {
  constructor(
    @Inject(ORDEM_SERVICO_READ_REPOSITORY)
    private readonly readRepository: OrdemServicoReadRepository,
    @Inject(ORDEM_SERVICO_WRITE_REPOSITORY)
    private readonly writeRepository: OrdemServicoWriteRepository,
  ) {}

  async execute({ id, input }: AdvanceOrdemServicoCommand): Promise<void> {
    const entity = await this.readRepository.findOrdemServicoById(id);
    if (!entity) {
      throw new NotFoundException(`Ordem de serviço com ID ${id} não encontrada.`);
    }

    if (input.status !== undefined) entity.props.status = Status.create(input.status);
    if (input.diagnosticoMecanico !== undefined) {
      entity.props.diagnosticoMecanico = input.diagnosticoMecanico;
    }
    if (input.itensOrcamento !== undefined) entity.props.itensOrcamento = input.itensOrcamento;

    await this.writeRepository.updateOrdemServico(entity);
  }
}
