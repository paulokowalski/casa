import type { Tone } from '../../../styles/tokens';
import type { ServidorHost, UnidadeHost } from '../../../types/servidor';
import { dataHora, relativo } from '../formatos';

type Atualizacoes = ServidorHost['atualizacoes'];

const LIMITE_DE_EVENTOS_DO_KERNEL = 5;

export function nomeUnidade(u: UnidadeHost): string {
  return u.unidade.replace(/\.service$/, '');
}

export function tomDaUnidade(u: UnidadeHost): Tone {
  if (!u.ok || u.timerAtivo === false) return 'error';
  return u.reinicios > 0 ? 'warning' : 'success';
}

export function valorDaTarefa(u: UnidadeHost): string {
  if (u.timerAtivo === false) return 'timer parado';
  if (!u.ok) return `falhou (${u.resultado})`;
  return `${relativo(u.ultimaExecucao)} · próx. ${relativo(u.proximaExecucao)}`;
}

export function valorDoServico(u: UnidadeHost): string {
  if (!u.ok) return u.estado;
  return u.reinicios > 0 ? `rodando · ${u.reinicios} reinício(s)` : 'rodando';
}

export function subtituloDosServicos(falhas: string[]): string {
  return falhas.length > 0
    ? `Unidades com falha no systemd: ${falhas.join(', ')}`
    : 'Nenhuma unidade com falha no systemd';
}

export function textoDoReinicio(a: Atualizacoes): string {
  if (!a.reinicioNecessario) return 'não';
  return a.reinicioPor.length > 0 ? `sim (${a.reinicioPor.join(', ')})` : 'sim';
}

export function valorDosPacotes(a: Atualizacoes): string {
  return a.pacotesSeguranca > 0
    ? `${a.pacotesPendentes} (${a.pacotesSeguranca} de segurança)`
    : String(a.pacotesPendentes);
}

export function tomDosPacotes(a: Atualizacoes): Tone {
  if (a.pacotesSeguranca > 0) return 'error';
  return a.pacotesPendentes > 0 ? 'info' : 'success';
}

export function valorDasImagens(a: Atualizacoes): string {
  if (a.imagensErro) return 'não verificado';
  return a.imagensVerificadasEm ? String((a.imagensDesatualizadas ?? []).length) : '—';
}

export function tomDasImagens(a: Atualizacoes): Tone {
  if (a.imagensErro) return 'warning';
  if ((a.imagensDesatualizadas ?? []).length > 0) return 'info';
  return a.imagensVerificadasEm ? 'success' : 'neutral';
}

export function dicaDasImagens(a: Atualizacoes): string {
  const ultima = a.imagensVerificadasEm
    ? `Última verificação: ${dataHora(a.imagensVerificadasEm)}`
    : 'Ainda não verificadas';
  return a.imagensErro ? `${a.imagensErro}. ${ultima}` : ultima;
}

export function tomDoKernel(eventos: number): Tone {
  if (eventos === 0) return 'success';
  return eventos > LIMITE_DE_EVENTOS_DO_KERNEL ? 'error' : 'warning';
}

export function metodoDoSsh(metodo: string): string {
  return metodo === 'publickey' ? 'chave' : metodo;
}
