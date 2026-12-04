import { ORDEM_SERVICO_API_URL } from './ordem-servico-api-url';
import type { OrdemServicoReadDto } from '../type/ordem-servico-read.dto';

export async function fetchOrdensServico(): Promise<OrdemServicoReadDto[]> {
  const response = await fetch(`${ORDEM_SERVICO_API_URL}/ordem-servico`, {
    cache: 'no-store',
  });

  if (!response.ok) {
    throw new Error(`Falha ao carregar Ordens de Serviço: HTTP ${response.status}.`);
  }

  const payload: unknown = await response.json();
  if (!Array.isArray(payload)) {
    throw new Error('A API retornou um formato inválido para a lista de Ordens de Serviço.');
  }

  return payload as OrdemServicoReadDto[];
}
