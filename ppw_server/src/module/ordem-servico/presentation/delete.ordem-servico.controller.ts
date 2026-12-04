import { Controller, Delete, Param } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { DeleteOrdemServicoCommand } from '../application/commands/delete-ordem-servico.command';

@Controller('ordem-servico')
export class DeleteOrdemServicoController {
  constructor(private readonly commandBus: CommandBus) {}

  @Delete(':id')
  async deleteOrdemServico(@Param('id') id: string): Promise<void> {
    await this.commandBus.execute(new DeleteOrdemServicoCommand(id));
  }
}
