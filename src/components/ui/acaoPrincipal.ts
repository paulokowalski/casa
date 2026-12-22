import type { ReactNode } from 'react';

export interface AcaoPrincipal {
  label: string;
  icon: ReactNode;
  onClick: () => void;
}

export const ATALHO_DA_ACAO = 'N';

export const dicaDaAcao = (label: string) => `${label} (atalho: ${ATALHO_DA_ACAO})`;
