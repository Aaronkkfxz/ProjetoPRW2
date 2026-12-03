import { Body, Controller, Param, Patch } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { AdvanceOrdemServicoCommand, AdvanceOrdemServicoInput } from '../application/commands/advance-ordem-servico.command';

@Controller('ordem-servico')
export class UpdateOrdemServicoController {
  constructor(private readonly commandBus: CommandBus) {}

  @Patch(':id')
  async updateOrdemServico(
    @Param('id') id: string,
    @Body() updateData: AdvanceOrdemServicoInput,
  ): Promise<void> {
    await this.commandBus.execute(new AdvanceOrdemServicoCommand(id, updateData));
  }
}
