import type { CreateOrdemServicoInput } from '../commands/create-ordem-servico.command';

export class OrdemServicoRequest implements CreateOrdemServicoInput {
  id?: string;

  cliente!: string;
  veiculo!: string;
  problemaRelatado!: string;
  diagnosticoMecanico?: string;

  itensOrcamento?: { descricao: string; valor: number }[];

  prioridade?: 'BAIXA' | 'MEDIA' | 'ALTA';
  status?: 'ABERTURA_DIAGNOSTICO' | 'APROVACAO_ORCAMENTO' | 'EXECUCAO_TRABALHO' | 'ENTREGA_CARRO';
}
