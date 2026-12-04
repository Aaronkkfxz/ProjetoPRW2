export interface HistoricoOrdemServicoReadDto {
  id: string;
  estado_anterior: string;
  novo_estado: string;
  autor_id: string;
  justificativa: string | null;
  timestamp: Date;
}

export interface OrdemServicoReadDto {
  id: string;
  cliente: string;
  veiculo: string;
  problemaRelatado: string;
  diagnosticoMecanico: string | null;
  itensOrcamento: { descricao: string; valor: number }[] | null;
  prioridade: 'BAIXA' | 'MEDIA' | 'ALTA';
  status:
    | 'ABERTURA_DIAGNOSTICO'
    | 'AGUARDANDO_APROVACAO'
    | 'AGUARDANDO_PECAS'
    | 'EXECUCAO_TRABALHO'
    | 'CONCLUIDO'
    | 'ENTREGUE';
  historico: HistoricoOrdemServicoReadDto[];
}
