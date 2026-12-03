import { OrdemServicoWriteRepository } from '../../../domain/ports/ordem-servico.write.repository';
import { DeleteOrdemServicoCommand } from '../delete-ordem-servico.command';
import { DeleteOrdemServicoHandler } from './delete-ordem-servico.handler';

describe('DeleteOrdemServicoHandler', () => {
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

  it('deletes the requested order and returns void', async () => {
    repository.deleteOrdemServico.mockResolvedValue(undefined);
    const handler = new DeleteOrdemServicoHandler(repository);

    await expect(handler.execute(new DeleteOrdemServicoCommand('order-123'))).resolves.toBeUndefined();

    expect(repository.deleteOrdemServico).toHaveBeenCalledWith('order-123');
  });
});
