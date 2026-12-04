import { Body, Controller, Param, Post } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { FaturarOrdemServicoCommand } from '../application/commands/faturar-ordem-servico.command';

@Controller('ordem-servico')
export class FaturarOrdemServicoController {
  constructor(private readonly commandBus: CommandBus) {}

  @Post(':id/faturar')
  async faturar(
    @Param('id') osId: string,
    @Body('pecaId') pecaId: string,
    @Body('quantidadeUsada') quantidadeUsada: number,
  ) {
    await this.commandBus.execute(new FaturarOrdemServicoCommand(osId, pecaId, quantidadeUsada));
    return { success: true, message: 'Transação ACID concluída: Estoque baixado e OS faturada.' };
  }
}
