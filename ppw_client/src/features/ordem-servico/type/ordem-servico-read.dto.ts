import type { OrdemServicoBudgetItem, OrdemServicoPrioridade, OrdemServicoStatus } from './ordem-servico.shared.type';

export interface HistoricoOrdemServicoReadDto {
  id: string;
  estado_anterior: string;
  novo_estado: string;
  autor_id: string;
  justificativa: string | null;
  timestamp: string;
}

export interface OrdemServicoReadDto {
  id: string;
  cliente: string;
  veiculo: string;
  problemaRelatado: string;
  diagnosticoMecanico: string | null;
  itensOrcamento: OrdemServicoBudgetItem[] | null;
  prioridade: OrdemServicoPrioridade;
  status: OrdemServicoStatus;
  historico: HistoricoOrdemServicoReadDto[];
}
