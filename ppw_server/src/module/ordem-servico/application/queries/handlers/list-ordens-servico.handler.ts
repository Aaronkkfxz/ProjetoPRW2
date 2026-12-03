import { Inject } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import {
  ORDEM_SERVICO_READ_REPOSITORY,
  OrdemServicoReadRepository,
} from '../../../domain/ports/ordem-servico.read.repository';
import { OrdemServicoReadDto } from '../../dto/ordem-servico-read.dto';
import { ListOrdensServicoQuery } from '../list-ordens-servico.query';
import { OrdemServicoReadMapper } from '../ordem-servico-read.mapper';

@QueryHandler(ListOrdensServicoQuery)
export class ListOrdensServicoHandler implements IQueryHandler<ListOrdensServicoQuery, OrdemServicoReadDto[]> {
  constructor(
    @Inject(ORDEM_SERVICO_READ_REPOSITORY)
    private readonly repository: OrdemServicoReadRepository,
  ) {}

  async execute(_query: ListOrdensServicoQuery): Promise<OrdemServicoReadDto[]> {
    const entities = await this.repository.findOrdemServicoAll();
    return entities.map((entity) => OrdemServicoReadMapper.toDto(entity));
  }
}
