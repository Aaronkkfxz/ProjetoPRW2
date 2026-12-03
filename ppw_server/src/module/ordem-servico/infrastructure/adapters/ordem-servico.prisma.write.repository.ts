import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../database/prisma.service';
import { OrdemServicoEntity } from '../../domain/entity/ordem-servico.entity';
import { OrdemServicoWriteRepository } from '../../domain/ports/ordem-servico.write.repository';
import { OrdemServicoMapper } from '../mappers/ordem-servico.mappers';

@Injectable()
export class OrdemServicoPrismaWriteRepository implements OrdemServicoWriteRepository {
  constructor(private readonly prisma: PrismaService) {}

  async criarOrdemServico(entity: OrdemServicoEntity): Promise<string> {
    const data = OrdemServicoMapper.toPrismaFromEntity(entity);

    // Aponta para a nova tabela de Ordens de Serviço
    const osCriada = await this.prisma.ordemServico.create({
      data: data as any,
      select: { id: true },
    });

    return osCriada.id;
  }

  async updateOrdemServico(entity: OrdemServicoEntity): Promise<void> {
    const data = OrdemServicoMapper.toPrismaFromEntity(entity);

    await this.prisma.ordemServico.update({
      where: { id: entity.props.id },
      data: {
        status: data.status as any,
        diagnosticoMecanico: data.diagnosticoMecanico,
        itensOrcamento: data.itensOrcamento as any,
      },
    });
  }

  async deleteOrdemServico(id: string): Promise<void> {
    await this.prisma.ordemServico.delete({
      where: { id },
    });
  }

  async alocarPecaEFaturar(osId: string, pecaId: string, quantidadeUsada: number, autorId: string): Promise<void> {
    try {
      if (!Number.isInteger(quantidadeUsada) || quantidadeUsada <= 0) {
        throw new Error('A quantidade faturada deve ser um inteiro maior que zero.');
      }

      await this.prisma.$transaction(async (tx) => {
        const ordemServicoAtualizada = await tx.ordemServico.updateMany({
          where: { id: osId, status: 'EXECUCAO_TRABALHO' },
          data: { status: 'CONCLUIDO' },
        });

        if (ordemServicoAtualizada.count !== 1) {
          const ordemServico = await tx.ordemServico.findUnique({
            where: { id: osId },
            select: { id: true },
          });

          if (!ordemServico) {
            throw new Error('Ordem de Serviço não encontrada.');
          }

          throw new Error('A Ordem de Serviço só pode ser faturada no status EXECUCAO_TRABALHO.');
        }

        const estoqueAtualizado = await tx.pecaEstoque.updateMany({
          where: { id: pecaId, quantidade: { gte: quantidadeUsada } },
          data: { quantidade: { decrement: quantidadeUsada } },
        });

        if (estoqueAtualizado.count !== 1) {
          const peca = await tx.pecaEstoque.findUnique({
            where: { id: pecaId },
            select: { id: true },
          });

          if (!peca) {
            throw new Error('Peça de estoque não encontrada.');
          }

          throw new Error('Estoque insuficiente para alocar esta peça.');
        }

        const peca = await tx.pecaEstoque.findUnique({
          where: { id: pecaId },
          select: { nome: true },
        });

        if (!peca) {
          throw new Error('Peça de estoque não encontrada.');
        }

        await tx.historicoOS.create({
          data: {
            id_registro: osId,
            estado_anterior: 'EXECUCAO_TRABALHO',
            novo_estado: 'CONCLUIDO',
            autor_id: autorId,
            justificativa: `Baixa atômica de ${quantidadeUsada}x ${peca.nome} aplicada ao estoque.`,
          },
        });
      });
    } catch (error) {
      throw new Error(`Falha na transação atômica: ${(error as Error).message}`);
    }
  }
}
