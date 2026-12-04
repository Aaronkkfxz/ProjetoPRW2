'use server';

import { revalidatePath } from 'next/cache';
import type {
  CreateOrdemServicoCommand,
  DeleteOrdemServicoCommand,
  FaturarOrdemServicoCommand,
  FaturarOrdemServicoRequest,
  UpdateOrdemServicoCommand,
} from '../type/ordem-servico-command.type';
import { ordemServicoSchema } from '../schema/ordem-servico.schema';
import type { CreateOrdemServicoFormData } from '../schema/ordem-servico.schema';
import type { ActionState } from '../type/ordem-servico.type';
import { ORDEM_SERVICO_API_URL } from './ordem-servico-api-url';
import { z } from 'zod';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function extractErrorMessage(payload: unknown): string | undefined {
  if (!isRecord(payload) || !('message' in payload)) {
    return undefined;
  }

  const { message } = payload;
  if (typeof message === 'string') {
    return message;
  }

  if (Array.isArray(message)) {
    const messages = message.filter((item): item is string => typeof item === 'string');
    return messages.length > 0 ? messages.join(', ') : undefined;
  }

  return undefined;
}

async function getApiErrorMessage(response: Response, fallback: string): Promise<string> {
  const body = await response.text();
  if (!body) {
    return `${fallback} (HTTP ${response.status}).`;
  }

  try {
    return extractErrorMessage(JSON.parse(body)) ?? `${fallback} (HTTP ${response.status}).`;
  } catch {
    return body;
  }
}

function revalidateOrdemServicoPages() {
  revalidatePath('/');
  revalidatePath('/ordem-servico');
}

function createConfirmedWithoutValidId(): ActionState<string> {
  revalidateOrdemServicoPages();
  return {
    success: false,
    retryBlocked: true,
    message:
      'A API confirmou a criação, mas não retornou um identificador UUID válido. A listagem foi atualizada; não envie esta mesma criação novamente.',
  };
}

export async function createOrdemServico(
  _previousState: ActionState<string>,
  data: CreateOrdemServicoFormData | FormData,
): Promise<ActionState<string>> {
  try {
    const rawData = data instanceof FormData ? Object.fromEntries(data.entries()) : data;
    const validatedData = ordemServicoSchema.safeParse(rawData);

    if (!validatedData.success) {
      return {
        success: false,
        message: 'Erro de validação nos dados enviados.',
        errors: validatedData.error.flatten().fieldErrors,
      };
    }

    const command: CreateOrdemServicoCommand = validatedData.data;
    const response = await fetch(`${ORDEM_SERVICO_API_URL}/ordem-servico`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(command),
    });

    if (!response.ok) {
      return {
        success: false,
        message: await getApiErrorMessage(response, 'Erro ao criar a O.S.'),
      };
    }

    let responseBody: string;
    try {
      responseBody = await response.text();
    } catch {
      return createConfirmedWithoutValidId();
    }

    const createdId = responseBody;
    const requestedId = validatedData.data.id;
    const idMatchesContract =
      requestedId && requestedId.length > 0 ? createdId === requestedId : z.uuid().safeParse(createdId).success;

    if (!createdId || !idMatchesContract) {
      return createConfirmedWithoutValidId();
    }

    revalidateOrdemServicoPages();
    return { success: true, message: 'Ordem de Serviço criada com sucesso!', data: createdId };
  } catch {
    return { success: false, message: 'Erro de comunicação com o servidor.' };
  }
}

export async function updateOrdemServicoAction(
  id: string,
  command: UpdateOrdemServicoCommand,
): Promise<ActionState<void>> {
  try {
    const response = await fetch(`${ORDEM_SERVICO_API_URL}/ordem-servico/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(command),
    });

    if (!response.ok) {
      return {
        success: false,
        message: await getApiErrorMessage(response, 'Erro ao avançar etapa.'),
      };
    }

    revalidateOrdemServicoPages();
    return { success: true, message: 'Status atualizado com sucesso!' };
  } catch {
    return { success: false, message: 'Erro na requisição de atualização.' };
  }
}

export async function deleteOrdemServicoAction(command: DeleteOrdemServicoCommand): Promise<ActionState<void>> {
  try {
    const response = await fetch(
      `${ORDEM_SERVICO_API_URL}/ordem-servico/${encodeURIComponent(command.ordemServicoId)}`,
      { method: 'DELETE' },
    );

    if (!response.ok) {
      return {
        success: false,
        message: await getApiErrorMessage(response, 'Erro ao excluir a O.S.'),
      };
    }

    revalidateOrdemServicoPages();
    return { success: true, message: 'Ordem de Serviço excluída com sucesso.' };
  } catch {
    return { success: false, message: 'Erro na requisição de exclusão.' };
  }
}

export async function faturarOrdemServicoAction(command: FaturarOrdemServicoCommand): Promise<ActionState<void>> {
  try {
    const request: FaturarOrdemServicoRequest = {
      pecaId: command.pecaId,
      quantidadeUsada: command.quantidadeUsada,
    };
    const response = await fetch(
      `${ORDEM_SERVICO_API_URL}/ordem-servico/${encodeURIComponent(command.ordemServicoId)}/faturar`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request),
      },
    );

    if (!response.ok) {
      return {
        success: false,
        message: await getApiErrorMessage(response, 'Erro ao faturar a O.S.'),
      };
    }

    let result: unknown;
    try {
      result = await response.json();
    } catch {
      return { success: false, message: 'A API retornou uma resposta inválida ao faturar a O.S.' };
    }

    if (!isRecord(result) || result.success !== true || typeof result.message !== 'string') {
      return { success: false, message: 'A API retornou uma resposta inválida ao faturar a O.S.' };
    }

    revalidateOrdemServicoPages();
    return { success: true, message: result.message };
  } catch {
    return { success: false, message: 'Erro de comunicação com o servidor.' };
  }
}
