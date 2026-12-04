export const ORDEM_SERVICO_PRIORIDADES = ['BAIXA', 'MEDIA', 'ALTA'] as const;

export type OrdemServicoPrioridade = (typeof ORDEM_SERVICO_PRIORIDADES)[number];

export const ORDEM_SERVICO_STATUS = [
  'ABERTURA_DIAGNOSTICO',
  'AGUARDANDO_APROVACAO',
  'AGUARDANDO_PECAS',
  'EXECUCAO_TRABALHO',
  'CONCLUIDO',
  'ENTREGUE',
] as const;

export type OrdemServicoStatus = (typeof ORDEM_SERVICO_STATUS)[number];

export interface OrdemServicoBudgetItem {
  descricao: string;
  valor: number;
}
