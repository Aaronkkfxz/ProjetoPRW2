import { randomUUID } from 'crypto';
import { PrismaService } from '../../../../database/prisma.service';
import { OrdemServicoPrismaWriteRepository } from './ordem-servico.prisma.write.repository';

const testDatabaseUrl = process.env.ORDENS_SERVICO_TEST_DATABASE_URL;
const describeWithTestDatabase = testDatabaseUrl ? describe : describe.skip;

type TestStatus =
  'ABERTURA_DIAGNOSTICO' | 'AGUARDANDO_APROVACAO' | 'AGUARDANDO_PECAS' | 'EXECUCAO_TRABALHO' | 'CONCLUIDO' | 'ENTREGUE';

if (testDatabaseUrl) {
  const databaseName = decodeURIComponent(new URL(testDatabaseUrl).pathname.slice(1));
  if (!/(^|[_-])test([_-]|$)/i.test(databaseName)) {
    throw new Error('ORDENS_SERVICO_TEST_DATABASE_URL must point to a database with "test" in its name.');
  }
}

describeWithTestDatabase('OrdemServicoPrismaWriteRepository billing integration', () => {
  let prisma: PrismaService;
  let repository: OrdemServicoPrismaWriteRepository;
  let originalDatabaseUrl: string | undefined;
  let orderIds: string[] = [];
  let partIds: string[] = [];
  let failureTriggerCreated = false;

  beforeAll(async () => {
    originalDatabaseUrl = process.env.DATABASE_URL;
    process.env.DATABASE_URL = testDatabaseUrl;
    prisma = new PrismaService();
    await prisma.onModuleInit();
    repository = new OrdemServicoPrismaWriteRepository(prisma);

    await prisma.$executeRawUnsafe('CREATE SCHEMA IF NOT EXISTS bi304128x');
    await prisma.$executeRawUnsafe(`
      DO $$ BEGIN
        CREATE TYPE bi304128x."Prioridade" AS ENUM ('BAIXA', 'MEDIA', 'ALTA');
      EXCEPTION WHEN duplicate_object THEN NULL;
      END $$;
    `);
    await prisma.$executeRawUnsafe(`
      DO $$ BEGIN
        CREATE TYPE bi304128x."Status" AS ENUM (
          'ABERTURA_DIAGNOSTICO',
          'AGUARDANDO_APROVACAO',
          'AGUARDANDO_PECAS',
          'EXECUCAO_TRABALHO',
          'CONCLUIDO',
          'ENTREGUE'
        );
      EXCEPTION WHEN duplicate_object THEN NULL;
      END $$;
    `);
    for (const status of [
      'ABERTURA_DIAGNOSTICO',
      'AGUARDANDO_APROVACAO',
      'AGUARDANDO_PECAS',
      'EXECUCAO_TRABALHO',
      'CONCLUIDO',
      'ENTREGUE',
    ]) {
      await prisma.$executeRawUnsafe(`ALTER TYPE bi304128x."Status" ADD VALUE IF NOT EXISTS '${status}'`);
    }
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS bi304128x.ordens_servico (
        id TEXT PRIMARY KEY,
        cliente TEXT NOT NULL,
        veiculo TEXT NOT NULL,
        "problemaRelatado" TEXT NOT NULL,
        "diagnosticoMecanico" TEXT,
        "itensOrcamento" JSONB,
        prioridade bi304128x."Prioridade" NOT NULL DEFAULT 'BAIXA',
        status bi304128x."Status" NOT NULL DEFAULT 'ABERTURA_DIAGNOSTICO',
        created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP(3),
        deleted_at TIMESTAMP(3)
      )
    `);
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS bi304128x.pecas_estoque (
        id TEXT PRIMARY KEY,
        nome TEXT NOT NULL,
        quantidade INTEGER NOT NULL DEFAULT 0,
        preco DOUBLE PRECISION NOT NULL
      )
    `);
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS bi304128x.historico_os (
        id TEXT PRIMARY KEY,
        id_registro TEXT NOT NULL REFERENCES bi304128x.ordens_servico(id),
        estado_anterior bi304128x."Status" NOT NULL,
        novo_estado bi304128x."Status" NOT NULL,
        autor_id TEXT NOT NULL,
        justificativa TEXT,
        timestamp TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);
    await prisma.$executeRawUnsafe(`
      CREATE OR REPLACE FUNCTION bi304128x.reject_cqrs_billing_failure()
      RETURNS trigger AS $body$
      BEGIN
        IF NEW.autor_id LIKE 'cqrs-integration-fail-%' THEN
          RAISE EXCEPTION 'intentional billing integration failure';
        END IF;
        RETURN NEW;
      END;
      $body$ LANGUAGE plpgsql
    `);
    await prisma.$executeRawUnsafe('DROP TRIGGER IF EXISTS cqrs_billing_failure_trigger ON bi304128x.historico_os');
    await prisma.$executeRawUnsafe(`
      CREATE TRIGGER cqrs_billing_failure_trigger
      BEFORE INSERT ON bi304128x.historico_os
      FOR EACH ROW EXECUTE FUNCTION bi304128x.reject_cqrs_billing_failure()
    `);
    failureTriggerCreated = true;
  });

  beforeEach(() => {
    orderIds = [];
    partIds = [];
  });

  afterEach(async () => {
    if (orderIds.length > 0) {
      await prisma.historicoOS.deleteMany({ where: { id_registro: { in: orderIds } } });
      await prisma.ordemServico.deleteMany({ where: { id: { in: orderIds } } });
    }

    if (partIds.length > 0) {
      await prisma.pecaEstoque.deleteMany({ where: { id: { in: partIds } } });
    }
  });

  afterAll(async () => {
    try {
      if (prisma) {
        if (failureTriggerCreated) {
          await prisma.$executeRawUnsafe(
            'DROP TRIGGER IF EXISTS cqrs_billing_failure_trigger ON bi304128x.historico_os',
          );
          await prisma.$executeRawUnsafe('DROP FUNCTION IF EXISTS bi304128x.reject_cqrs_billing_failure()');
        }
        await prisma.onModuleDestroy();
      }
    } finally {
      if (originalDatabaseUrl === undefined) {
        delete process.env.DATABASE_URL;
      } else {
        process.env.DATABASE_URL = originalDatabaseUrl;
      }
    }
  });

  it('bills an order in EXECUCAO_TRABALHO and records its stock and history changes', async () => {
    const orderId = await createOrder('EXECUCAO_TRABALHO');
    const partId = await createPart(5);

    await repository.alocarPecaEFaturar(orderId, partId, 2, 'integration-test');

    const [order, part, history] = await Promise.all([
      prisma.ordemServico.findUnique({ where: { id: orderId }, select: { status: true } }),
      prisma.pecaEstoque.findUnique({ where: { id: partId }, select: { quantidade: true } }),
      prisma.historicoOS.findMany({ where: { id_registro: orderId } }),
    ]);

    expect(order?.status).toBe('CONCLUIDO');
    expect(part?.quantidade).toBe(3);
    expect(history).toHaveLength(1);
    expect(history[0]).toMatchObject({
      estado_anterior: 'EXECUCAO_TRABALHO',
      novo_estado: 'CONCLUIDO',
      autor_id: 'integration-test',
    });
  });

  it.each([
    'ABERTURA_DIAGNOSTICO',
    'AGUARDANDO_APROVACAO',
    'AGUARDANDO_PECAS',
    'CONCLUIDO',
    'ENTREGUE',
  ] as TestStatus[])('rejects billing while the order is in %s', async (status) => {
    const orderId = await createOrder(status);
    const partId = await createPart(5);

    await expect(repository.alocarPecaEFaturar(orderId, partId, 2, 'integration-test')).rejects.toThrow(
      'EXECUCAO_TRABALHO',
    );

    const [order, part, historyCount] = await Promise.all([
      prisma.ordemServico.findUnique({ where: { id: orderId }, select: { status: true } }),
      prisma.pecaEstoque.findUnique({ where: { id: partId }, select: { quantidade: true } }),
      prisma.historicoOS.count({ where: { id_registro: orderId } }),
    ]);

    expect(order?.status).toBe(status);
    expect(part?.quantidade).toBe(5);
    expect(historyCount).toBe(0);
  });

  it.each([0, -1])('rejects a billed quantity of %i', async (quantity) => {
    const orderId = await createOrder('EXECUCAO_TRABALHO');
    const partId = await createPart(5);

    await expect(repository.alocarPecaEFaturar(orderId, partId, quantity, 'integration-test')).rejects.toThrow(
      'maior que zero',
    );

    const [order, part, historyCount] = await Promise.all([
      prisma.ordemServico.findUnique({ where: { id: orderId }, select: { status: true } }),
      prisma.pecaEstoque.findUnique({ where: { id: partId }, select: { quantidade: true } }),
      prisma.historicoOS.count({ where: { id_registro: orderId } }),
    ]);

    expect(order?.status).toBe('EXECUCAO_TRABALHO');
    expect(part?.quantidade).toBe(5);
    expect(historyCount).toBe(0);
  });

  it('rolls back the order claim when stock is insufficient', async () => {
    const orderId = await createOrder('EXECUCAO_TRABALHO');
    const partId = await createPart(1);

    await expect(repository.alocarPecaEFaturar(orderId, partId, 2, 'integration-test')).rejects.toThrow(
      'Estoque insuficiente',
    );

    const [order, part, historyCount] = await Promise.all([
      prisma.ordemServico.findUnique({ where: { id: orderId }, select: { status: true } }),
      prisma.pecaEstoque.findUnique({ where: { id: partId }, select: { quantidade: true } }),
      prisma.historicoOS.count({ where: { id_registro: orderId } }),
    ]);

    expect(order?.status).toBe('EXECUCAO_TRABALHO');
    expect(part?.quantidade).toBe(1);
    expect(historyCount).toBe(0);
  });

  it('rolls back the stock deduction and order status when history creation fails', async () => {
    const orderId = await createOrder('EXECUCAO_TRABALHO');
    const partId = await createPart(5);

    await expect(
      repository.alocarPecaEFaturar(orderId, partId, 2, `cqrs-integration-fail-${randomUUID()}`),
    ).rejects.toThrow('intentional billing integration failure');

    const [order, part, historyCount] = await Promise.all([
      prisma.ordemServico.findUnique({ where: { id: orderId }, select: { status: true } }),
      prisma.pecaEstoque.findUnique({ where: { id: partId }, select: { quantidade: true } }),
      prisma.historicoOS.count({ where: { id_registro: orderId } }),
    ]);

    expect(order?.status).toBe('EXECUCAO_TRABALHO');
    expect(part?.quantidade).toBe(5);
    expect(historyCount).toBe(0);
  });

  it('rejects billing an order more than once', async () => {
    const orderId = await createOrder('EXECUCAO_TRABALHO');
    const partId = await createPart(5);

    await repository.alocarPecaEFaturar(orderId, partId, 2, 'integration-test');
    await expect(repository.alocarPecaEFaturar(orderId, partId, 2, 'integration-test')).rejects.toThrow(
      'EXECUCAO_TRABALHO',
    );

    const [order, part, historyCount] = await Promise.all([
      prisma.ordemServico.findUnique({ where: { id: orderId }, select: { status: true } }),
      prisma.pecaEstoque.findUnique({ where: { id: partId }, select: { quantidade: true } }),
      prisma.historicoOS.count({ where: { id_registro: orderId } }),
    ]);

    expect(order?.status).toBe('CONCLUIDO');
    expect(part?.quantidade).toBe(3);
    expect(historyCount).toBe(1);
  });

  it('does not bill an order or deduct stock twice for simultaneous requests', async () => {
    const orderId = await createOrder('EXECUCAO_TRABALHO');
    const partId = await createPart(5);

    const results = await Promise.allSettled([
      repository.alocarPecaEFaturar(orderId, partId, 3, 'integration-test'),
      repository.alocarPecaEFaturar(orderId, partId, 3, 'integration-test'),
    ]);

    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
    expect(results.filter((result) => result.status === 'rejected')).toHaveLength(1);

    const [order, part, historyCount] = await Promise.all([
      prisma.ordemServico.findUnique({ where: { id: orderId }, select: { status: true } }),
      prisma.pecaEstoque.findUnique({ where: { id: partId }, select: { quantidade: true } }),
      prisma.historicoOS.count({ where: { id_registro: orderId } }),
    ]);

    expect(order?.status).toBe('CONCLUIDO');
    expect(part?.quantidade).toBe(2);
    expect(historyCount).toBe(1);
  });

  it('does not overdraw shared stock for simultaneous orders', async () => {
    const firstOrderId = await createOrder('EXECUCAO_TRABALHO');
    const secondOrderId = await createOrder('EXECUCAO_TRABALHO');
    const partId = await createPart(5);

    const results = await Promise.allSettled([
      repository.alocarPecaEFaturar(firstOrderId, partId, 4, 'integration-test'),
      repository.alocarPecaEFaturar(secondOrderId, partId, 4, 'integration-test'),
    ]);

    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
    expect(results.filter((result) => result.status === 'rejected')).toHaveLength(1);

    const [orders, part, historyCount] = await Promise.all([
      prisma.ordemServico.findMany({
        where: { id: { in: [firstOrderId, secondOrderId] } },
        select: { status: true },
      }),
      prisma.pecaEstoque.findUnique({ where: { id: partId }, select: { quantidade: true } }),
      prisma.historicoOS.count({ where: { id_registro: { in: [firstOrderId, secondOrderId] } } }),
    ]);

    expect(orders.filter((order) => order.status === 'CONCLUIDO')).toHaveLength(1);
    expect(orders.filter((order) => order.status === 'EXECUCAO_TRABALHO')).toHaveLength(1);
    expect(part?.quantidade).toBe(1);
    expect(historyCount).toBe(1);
  });

  async function createOrder(status: TestStatus): Promise<string> {
    const id = randomUUID();
    orderIds.push(id);
    await prisma.ordemServico.create({
      data: {
        id,
        cliente: 'Integration test',
        veiculo: 'Test vehicle',
        problemaRelatado: 'Test issue',
        status,
      },
    });
    return id;
  }

  async function createPart(quantidade: number): Promise<string> {
    const id = randomUUID();
    partIds.push(id);
    await prisma.pecaEstoque.create({
      data: { id, nome: 'Test part', quantidade, preco: 1 },
    });
    return id;
  }
});
