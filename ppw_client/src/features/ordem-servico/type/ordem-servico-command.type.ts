import type { OrdemServicoBudgetItem, OrdemServicoPrioridade, OrdemServicoStatus } from './ordem-servico.shared.type';

export interface CreateOrdemServicoCommand {
  id?: string;
  cliente: string;
  veiculo: string;
  problemaRelatado: string;
  prioridade?: OrdemServicoPrioridade;
}

export interface UpdateOrdemServicoCommand {
  status?: OrdemServicoStatus;
  diagnosticoMecanico?: string;
  itensOrcamento?: OrdemServicoBudgetItem[];
}

export interface DeleteOrdemServicoCommand {
  ordemServicoId: string;
}

export interface FaturarOrdemServicoCommand {
  ordemServicoId: string;
  pecaId: string;
  quantidadeUsada: number;
}

export type FaturarOrdemServicoRequest = Pick<FaturarOrdemServicoCommand, 'pecaId' | 'quantidadeUsada'>;
