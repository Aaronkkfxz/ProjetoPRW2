import { NotFoundException } from '@nestjs/common';
import { OrdemServicoEntity } from '../../../domain/entity/ordem-servico.entity';
import { OrdemServicoReadRepository } from '../../../domain/ports/ordem-servico.read.repository';
import { OrdemServicoWriteRepository } from '../../../domain/ports/ordem-servico.write.repository';
import { OrdemServicoStatusEnum } from '../../../domain/value-objects/status.value.object';
import { AdvanceOrdemServicoCommand } from '../advance-ordem-servico.command';
import { AdvanceOrdemServicoHandler } from './advance-ordem-servico.handler';

describe('AdvanceOrdemServicoHandler', () => {
  const readRepository = {
    findOrdemServicoAll: jest.fn(),
    findOrdemServicoById: jest.fn(),
  } satisfies jest.Mocked<OrdemServicoReadRepository>;
  const writeRepository = {
    criarOrdemServico: jest.fn(),
    updateOrdemServico: jest.fn(),
    updateOrdemServicoStatus: jest.fn(),
    deleteOrdemServico: jest.fn(),
    alocarPecaEFaturar: jest.fn(),
  } satisfies jest.Mocked<OrdemServicoWriteRepository>;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('persists the provided update without adding status-transition rules', async () => {
    const order = OrdemServicoEntity.criarNova('order-123', 'Ana', 'Carro', 'Ruído', 'BAIXA');
    readRepository.findOrdemServicoById.mockResolvedValue(order);
    const handler = new AdvanceOrdemServicoHandler(readRepository, writeRepository);

    await expect(
      handler.execute(
        new AdvanceOrdemServicoCommand('order-123', {
          status: OrdemServicoStatusEnum.ENTREGUE,
          diagnosticoMecanico: 'Diagnóstico registrado',
          itensOrcamento: [{ descricao: 'Peça', valor: 10 }],
        }),
      ),
    ).resolves.toBeUndefined();

    expect(order.props.status.value).toBe(OrdemServicoStatusEnum.ENTREGUE);
    expect(order.props.diagnosticoMecanico).toBe('Diagnóstico registrado');
    expect(order.props.itensOrcamento).toEqual([{ descricao: 'Peça', valor: 10 }]);
    expect(writeRepository.updateOrdemServico).toHaveBeenCalledWith(order);
  });

  it('reports an unknown order as not found', async () => {
    readRepository.findOrdemServicoById.mockResolvedValue(null);
    const handler = new AdvanceOrdemServicoHandler(readRepository, writeRepository);

    await expect(
      handler.execute(new AdvanceOrdemServicoCommand('missing', { status: OrdemServicoStatusEnum.CONCLUIDO })),
    ).rejects.toBeInstanceOf(NotFoundException);

    expect(writeRepository.updateOrdemServico).not.toHaveBeenCalled();
  });
});
