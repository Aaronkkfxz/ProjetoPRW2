import { OrdemServicoWriteRepository } from '../../../domain/ports/ordem-servico.write.repository';
import { CreateOrdemServicoCommand } from '../create-ordem-servico.command';
import { CreateOrdemServicoHandler } from './create-ordem-servico.handler';

describe('CreateOrdemServicoHandler', () => {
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

  it('creates an order and returns only its identifier', async () => {
    repository.criarOrdemServico.mockResolvedValue('order-123');
    const handler = new CreateOrdemServicoHandler(repository);

    await expect(
      handler.execute(
        new CreateOrdemServicoCommand({
          cliente: 'Ana',
          veiculo: 'Carro',
          problemaRelatado: 'Ruído',
          prioridade: 'ALTA',
        }),
      ),
    ).resolves.toBe('order-123');

    expect(repository.criarOrdemServico).toHaveBeenCalledTimes(1);
    expect(repository.criarOrdemServico.mock.calls[0][0].props.prioridade.value).toBe('ALTA');
  });
});
