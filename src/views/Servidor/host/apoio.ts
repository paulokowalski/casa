import type { Tone } from '../../../styles/tokens';
import type { NivelEvento } from '../../../types/servidor';

export const grade = {
  display: 'grid',
  gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))', xl: 'repeat(3, minmax(0, 1fr))' },
  gap: { xs: 2, md: 2.5 },
} as const;

export const coluna = { display: 'flex', flexDirection: 'column', gap: 1 } as const;

export const TOM_NIVEL: Record<NivelEvento, Tone> = {
  info: 'info',
  sucesso: 'success',
  atencao: 'warning',
  erro: 'error',
};

export const ROTULO_TIPO: Record<string, string> = {
  ssh: 'SSH',
  backup: 'Backup',
  alerta: 'Alerta',
  servico: 'Serviço',
  disco: 'Disco',
  container: 'Container',
  internet: 'Internet',
  tailscale: 'Tailscale',
  reboot: 'Atualização',
  kernel: 'Kernel',
  boot: 'Boot',
};
