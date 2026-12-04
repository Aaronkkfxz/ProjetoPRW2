import { OrdemServicoEntity } from '../entity/ordem-servico.entity';

export const ORDEM_SERVICO_WRITE_REPOSITORY = 'ORDEM_SERVICO_WRITE_REPOSITORY';

export interface OrdemServicoWriteRepository {
  criarOrdemServico(entity: OrdemServicoEntity): Promise<string>;

  updateOrdemServico(entity: OrdemServicoEntity): Promise<void>;

  deleteOrdemServico(id: string): Promise<void>;

  alocarPecaEFaturar(osId: string, pecaId: string, quantidadeUsada: number, autorId: string): Promise<void>;
}
