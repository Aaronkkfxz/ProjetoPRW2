import { z } from 'zod';
import { ORDEM_SERVICO_PRIORIDADES } from '../type/ordem-servico.shared.type';

export const ordemServicoSchema = z.object({
  id: z.string().optional(),

  cliente: z
    .string()
    .min(3, 'O nome do cliente deve conter pelo menos três caracteres.')
    .max(50, 'O nome do cliente deve conter no máximo cinquenta caracteres.'),

  veiculo: z
    .string()
    .min(2, 'O veículo deve ter no mínimo dois caracteres.')
    .max(50, 'O veículo deve conter no máximo cinquenta caracteres.'),

  problemaRelatado: z
    .string()
    .min(5, 'O problema relatado deve ter no mínimo cinco caracteres.')
    .max(255, 'O problema relatado deve ter no máximo 255 caracteres.'),

  prioridade: z.enum(ORDEM_SERVICO_PRIORIDADES, {
    message: 'Selecione uma prioridade válida',
  }),
});

export type CreateOrdemServicoFormData = z.infer<typeof ordemServicoSchema>;
