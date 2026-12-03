import { Controller, Get } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { OrdemServicoReadDto } from '../application/dto/ordem-servico-read.dto';
import { ListOrdensServicoQuery } from '../application/queries/list-ordens-servico.query';

@Controller('ordem-servico')
export class FindAllOrdemServicoController {
  constructor(private readonly queryBus: QueryBus) {}

  @Get()
  async findAllOrdemServico(): Promise<OrdemServicoReadDto[]> {
    return this.queryBus.execute(new ListOrdensServicoQuery());
  }
}
