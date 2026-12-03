import { OrdemServicoEntity } from '../../domain/entity/ordem-servico.entity';
import { OrdemServicoReadDto } from '../dto/ordem-servico-read.dto';

export class OrdemServicoReadMapper {
  static toDto(entity: OrdemServicoEntity): OrdemServicoReadDto {
    return {
      id: entity.props.id,
      cliente: entity.props.cliente,
      veiculo: entity.props.veiculo,
      problemaRelatado: entity.props.problemaRelatado,
      diagnosticoMecanico: entity.props.diagnosticoMecanico ?? null,
      itensOrcamento: entity.props.itensOrcamento ?? null,
      prioridade: entity.props.prioridade.value,
      status: entity.props.status.value,
      historico: (entity.props.historico ?? []).map((entry) => ({
        id: entry.id,
        estado_anterior: entry.estado_anterior,
        novo_estado: entry.novo_estado,
        autor_id: entry.autor_id,
        justificativa: entry.justificativa ?? null,
        timestamp: entry.timestamp,
      })),
    };
  }
}
