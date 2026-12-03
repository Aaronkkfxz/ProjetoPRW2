import { OrdemServicoStatusEnum } from '../../domain/value-objects/status.value.object';

export interface AdvanceOrdemServicoInput {
  status?: OrdemServicoStatusEnum;
  diagnosticoMecanico?: string;
  itensOrcamento?: { descricao: string; valor: number }[];
}

export class AdvanceOrdemServicoCommand {
  constructor(
    public readonly id: string,
    public readonly input: AdvanceOrdemServicoInput,
  ) {}
}
