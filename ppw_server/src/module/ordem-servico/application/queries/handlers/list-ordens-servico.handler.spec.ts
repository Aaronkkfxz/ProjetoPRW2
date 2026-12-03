import { OrdemServicoEntity } from '../../../domain/entity/ordem-servico.entity';
import { OrdemServicoReadRepository } from '../../../domain/ports/ordem-servico.read.repository';
import { OrdemServicoStatusEnum } from '../../../domain/value-objects/status.value.object';
import { ListOrdensServicoQuery } from '../list-ordens-servico.query';
import { ListOrdensServicoHandler } from './list-ordens-servico.handler';

describe('ListOrdensServicoHandler', () => {
  const repository = {
    findOrdemServicoAll: jest.fn(),
    findOrdemServicoById: jest.fn(),
  } satisfies jest.Mocked<OrdemServicoReadRepository>;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns a read projection with the fields required by the screen', async () => {
    const order = OrdemServicoEntity.criarNova('order-123', 'Ana', 'Carro', 'Ruído', 'ALTA');
    order.props.diagnosticoMecanico = 'Diagnóstico';
    order.props.historico = [
      {
        id: 'history-1',
        estado_anterior: 'ABERTURA_DIAGNOSTICO',
        novo_estado: 'AGUARDANDO_APROVACAO',
        autor_id: 'mechanic-1',
        justificativa: null,
        timestamp: new Date('2026-01-02T03:04:05.000Z'),
      },
    ];
    repository.findOrdemServicoAll.mockResolvedValue([order]);
    const handler = new ListOrdensServicoHandler(repository);

    await expect(handler.execute(new ListOrdensServicoQuery())).resolves.toEqual([
      {
        id: 'order-123',
        cliente: 'Ana',
        veiculo: 'Carro',
        problemaRelatado: 'Ruído',
        diagnosticoMecanico: 'Diagnóstico',
        itensOrcamento: null,
        prioridade: 'ALTA',
        status: OrdemServicoStatusEnum.ABERTURA_DIAGNOSTICO,
        historico: [
          {
            id: 'history-1',
            estado_anterior: 'ABERTURA_DIAGNOSTICO',
            novo_estado: 'AGUARDANDO_APROVACAO',
            autor_id: 'mechanic-1',
            justificativa: null,
            timestamp: new Date('2026-01-02T03:04:05.000Z'),
          },
        ],
      },
    ]);
  });
});
