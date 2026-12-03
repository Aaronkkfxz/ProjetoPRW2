import { OrdemServicoEntity } from '../../domain/entity/ordem-servico.entity';

export class OrdemServicoMapper {
  static toEntityFromPrisma(raw: any) {
    return OrdemServicoEntity.restaurarDoBanco(
      raw.id,
      raw.cliente,
      raw.veiculo,
      raw.problemaRelatado,
      raw.prioridade,
      raw.status,
      raw.diagnosticoMecanico,
      raw.itensOrcamento,
      raw.historico,
    );
  }

  static toPrismaFromEntity(entity: OrdemServicoEntity) {
    return {
      // CORREÇÃO CRÍTICA AQUI: Se o ID for vazio (''), manda undefined.
      // Isso obriga o Prisma a usar o @default(uuid()) e gerar o ID automaticamente!
      id: entity.props.id === '' ? undefined : entity.props.id,

      cliente: entity.props.cliente,
      veiculo: entity.props.veiculo,
      problemaRelatado: entity.props.problemaRelatado,
      diagnosticoMecanico: entity.props.diagnosticoMecanico ?? null,
      itensOrcamento: entity.props.itensOrcamento ? JSON.parse(JSON.stringify(entity.props.itensOrcamento)) : null,
      prioridade: entity.props.prioridade.value,
      status: entity.props.status.value,
    };
  }

  static toListEntityFromListPrisma(rawList: any[]): OrdemServicoEntity[] {
    return rawList.map((raw) => this.toEntityFromPrisma(raw));
  }
}
