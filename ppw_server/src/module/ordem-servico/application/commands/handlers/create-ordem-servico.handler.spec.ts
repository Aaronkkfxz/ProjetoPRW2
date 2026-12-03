import { OrdemServicoEntity } from '../../../domain/entity/ordem-servico.entity';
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
    const savedOrder = OrdemServicoEntity.criarNova('order-123', 'Ana', 'Carro', 'Ruído', 'ALTA');
    repository.criarOrdemServico.mockResolvedValue(savedOrder);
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
