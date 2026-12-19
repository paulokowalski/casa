import type { ServidorAgora, ServidorHost } from '../../types/servidor';
import { formatDateBR } from '../../utils/format';
import { duracao } from './formatos';

export function subtituloDoServidor(agora: Pick<ServidorAgora, 'host' | 'modelo' | 'uptimeSegundos'> | null): string {
  if (!agora) return 'CPU, memória, temperatura, discos e rede';
  return [agora.host, agora.modelo, `ligado há ${duracao(agora.uptimeSegundos)}`].filter(Boolean).join(' · ');
}

export function lidoAgora(agora: Pick<ServidorAgora, 'lidoEm' | 'kernel'> | null): string {
  if (!agora) return 'Atualiza a cada 15 s';
  const kernel = agora.kernel ? ` · kernel ${agora.kernel}` : '';
  return `Lido às ${agora.lidoEm.slice(11, 19)} · atualiza a cada 15 s${kernel}`;
}

export function lidoPeloHost(host: Pick<ServidorHost, 'lidoEm'> | null): string {
  if (!host) return 'Atualiza a cada minuto';
  return `Lido pelo host às ${host.lidoEm.slice(11, 16)} · atualiza a cada minuto`;
}

export const infoDosDiscos = (saude: string | null, lido: string) => (saude ? `SMART: ${saude} · ${lido}` : lido);

export const tituloDoDia = (data: string, hoje: string) => (data === hoje ? 'Hoje' : `Dia ${formatDateBR(data)}`);
