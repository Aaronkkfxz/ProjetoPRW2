import { BadRequestException } from '@nestjs/common';
import { OrdemServicoWriteRepository } from '../../../domain/ports/ordem-servico.write.repository';
import { FaturarOrdemServicoCommand } from '../faturar-ordem-servico.command';
import { FaturarOrdemServicoHandler } from './faturar-ordem-servico.handler';

describe('FaturarOrdemServicoHandler', () => {
  const repository = {
    criarOrdemServico: jest.fn(),
    updateOrdemServico: jest.fn(),
    updateOrdemServicoStatus: jest.fn(),
    deleteOrdemServico: jest.fn(),
    alocarPecaEFaturar: jest.fn(),
  } satisfies jest.Mocked<OrdemServicoWriteRepository>;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('delegates billing to the transactional repository and returns void', async () => {
    repository.alocarPecaEFaturar.mockResolvedValue(undefined);
    const handler = new FaturarOrdemServicoHandler(repository);

    await expect(
      handler.execute(new FaturarOrdemServicoCommand('order-123', 'part-456', 2)),
    ).resolves.toBeUndefined();

    expect(repository.alocarPecaEFaturar).toHaveBeenCalledWith(
      'order-123',
      'part-456',
      2,
      'mecanico-aaron-001',
    );
  });

  it('preserves the existing bad-request error mapping', async () => {
    repository.alocarPecaEFaturar.mockRejectedValue(new Error('Estoque insuficiente'));
    const handler = new FaturarOrdemServicoHandler(repository);

    await expect(
      handler.execute(new FaturarOrdemServicoCommand('order-123', 'part-456', 2)),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
