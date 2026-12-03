export class FaturarOrdemServicoCommand {
  constructor(
    public readonly ordemServicoId: string,
    public readonly pecaId: string,
    public readonly quantidadeUsada: number,
  ) {}
}
