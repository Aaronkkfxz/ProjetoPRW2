'use client';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ColumnDef, flexRender, getCoreRowModel, getFilteredRowModel, useReactTable } from '@tanstack/react-table';
import { useMemo, useState } from 'react';
import * as Sentry from '@sentry/nextjs';

import { updateOrdemServicoAction } from '../api/ordem-servico.action';
import type { OrdemServicoReadDto } from '../type/ordem-servico-read.dto';
import { getOrdemServicoColumns } from './ordem-servico-columns';

import { OrdemServicoCreateDialog } from './OrdemServicoCreateDialog';
import { OrdemServicoCard } from '@/components/cards/OrdemServicoCard';

export interface OrdemServicoProps {
  ordensServico: OrdemServicoReadDto[];
  loadError?: string;
}

export default function OrdensServicoPage({ ordensServico, loadError }: OrdemServicoProps) {
  const [globalFilter, setGlobalFilter] = useState('');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [osSelecionada, setOsSelecionada] = useState<OrdemServicoReadDto | null>(null);

  // --- INÍCIO: ESTADOS PARA O TESTE DO GLITCHTIP ---
  const [forceError, setForceError] = useState(false);

  // 1. Disparador de Renderização (Capturado pelo error.tsx)
  if (forceError) {
    throw new Error('Falha intencional na interface para teste do GlitchTip (Client-Side)');
  }

  // 2. Disparador Assíncrono (Capturado explicitamente pelo Sentry)
  const simularQuedaBanco = async () => {
    try {
      throw new Error('Falha intencional de conexão (Teste GlitchTip Assíncrono)');
    } catch (err) {
      Sentry.captureException(err);
      alert('Erro assíncrono capturado e enviado ao GlitchTip!');
      throw err;
    }
  };
  // --- FIM: ESTADOS PARA O TESTE DO GLITCHTIP ---

  const handleOpenCreate = () => setIsFormOpen(true);
  const handleOpenUpdate = (os: OrdemServicoReadDto) => {
    setOsSelecionada(os);
    setIsEditOpen(true);
  };
  const handleOpenDelete = (id?: string) => console.log('Deletar OS:', id);

  const columns = useMemo<ColumnDef<OrdemServicoReadDto>[]>(
    () => getOrdemServicoColumns({ onEdit: handleOpenUpdate, onDelete: handleOpenDelete }),
    [],
  );

  const table = useReactTable({
    data: ordensServico ?? [],
    columns,
    state: { globalFilter },
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    initialState: { pagination: { pageSize: 5 } },
  });

  return (
    <div
      className="space-y-6"
      style={{ backgroundColor: '#0F1418', color: '#F5F7F8', minHeight: '100vh', padding: '2rem' }}
    >
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight" style={{ color: '#18A9E0' }}>
          Ordens de Serviço
        </h1>
        <p style={{ color: '#A7B0B7' }}>Gestão de veículos na oficina</p>
      </div>

      <div className="flex justify-between items-center">
        <Button
          onClick={handleOpenCreate}
          style={{ backgroundColor: '#18A9E0', color: '#FFF' }}
          className="hover:opacity-90 font-bold"
        >
          + Nova Ordem de Serviço
        </Button>
      </div>

      {loadError && (
        <p role="alert" className="rounded-md border border-red-500/50 bg-red-950/30 p-3 text-sm text-red-300">
          {loadError}
        </p>
      )}

      <div
        className="border rounded-xl w-full overflow-x-auto shadow-lg"
        style={{ borderColor: '#29343B', backgroundColor: '#182127' }}
      >
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headers) => (
              <TableRow key={headers.id} style={{ borderColor: '#29343B', backgroundColor: '#0B5D7A' }}>
                {headers.headers.map((header) => (
                  <TableHead key={header.id} style={{ color: '#F5F7F8', fontWeight: 'bold' }}>
                    {flexRender(header.column.columnDef.header, header.getContext())}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getCoreRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  style={{ borderColor: '#29343B', color: '#F5F7F8' }}
                  className="hover:bg-[#0F1418]/50 transition-colors"
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={columns.length} className="text-center py-8" style={{ color: '#A7B0B7' }}>
                  Nenhum veículo na oficina no momento
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <OrdemServicoCreateDialog isOpen={isFormOpen} onOpenChange={setIsFormOpen} />

      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="max-w-[700px] p-0 border-none bg-transparent shadow-none">
          <DialogTitle className="hidden">Editar Ordem de Serviço</DialogTitle>
          {osSelecionada && (
            <OrdemServicoCard
              os={osSelecionada}
              onUpdate={async (id, command) => {
                const res = await updateOrdemServicoAction(id, command);
                if (res.success) {
                  window.location.reload();
                } else {
                  alert('FALHA NA TRANSIÇÃO: ' + res.message);
                }
              }}
              onDelete={(id) => console.log('Deletar OS:', id)}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* --- INÍCIO: PAINEL DE TESTES DO GLITCHTIP --- */}
      <div
        className="mt-12 p-4 border rounded-xl shadow-lg"
        style={{ borderColor: '#ff4444', backgroundColor: '#2a1111' }}
      >
        <h3 className="text-lg font-bold mb-4" style={{ color: '#ff4444' }}>
          Painel de Testes - GlitchTip (Atividade 4)
        </h3>
        <div className="flex flex-wrap gap-4">
          <Button
            onClick={() => setForceError(true)}
            style={{ backgroundColor: '#ff4444', color: 'white' }}
            className="hover:opacity-90 font-bold"
          >
            1. Forçar Erro Client-Side
          </Button>
          <Button
            onClick={simularQuedaBanco}
            style={{ backgroundColor: '#ff8800', color: 'white' }}
            className="hover:opacity-90 font-bold"
          >
            2. Forçar Erro Assíncrono
          </Button>
        </div>
      </div>
      {/* --- FIM: PAINEL DE TESTES DO GLITCHTIP --- */}
    </div>
  );
}
