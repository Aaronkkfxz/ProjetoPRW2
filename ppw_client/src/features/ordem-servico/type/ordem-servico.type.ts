export interface OrdemServicoFormDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

export interface ActionState<T = void> {
  state?: number;
  success: boolean;
  message?: string;
  data?: T;
  errors?: Record<string, string[]>;
  retryBlocked?: boolean;
}

export const InitialActionOrdemServicoState: ActionState<string> = {
  state: 0,
  success: false,
  message: '',
};
