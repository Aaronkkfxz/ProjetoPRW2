export interface CreateOrdemServicoInput {
  id?: string;
  cliente: string;
  veiculo: string;
  problemaRelatado: string;
  prioridade?: 'BAIXA' | 'MEDIA' | 'ALTA';
}

export class CreateOrdemServicoCommand {
  constructor(public readonly input: CreateOrdemServicoInput) {}
}
