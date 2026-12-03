import { Body, Controller, Post } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { CreateOrdemServicoCommand } from '../application/commands/create-ordem-servico.command';
import { OrdemServicoRequest } from '../application/dto/ordem-servico.dto.request';

@Controller('ordem-servico')
export class CreateOrdemServicoController {
  constructor(private readonly commandBus: CommandBus) {}

  @Post()
  async createOrdemServico(@Body() createRequest: OrdemServicoRequest): Promise<string> {
    return this.commandBus.execute(new CreateOrdemServicoCommand(createRequest));
  }
}
