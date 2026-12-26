import type { Tone } from '../../../styles/tokens';
import type { LimiteVentilacao, ServidorDisco, VentilacaoAgora } from '../../../types/servidor';
import { formatDateBR } from '../../../utils/format';
import { graus, relativo } from '../formatos';
import { hora } from './apoio';

export interface Alvo {
  id: string;
  nome: string;
  detalhe?: string;
  temperatura: number | null;
  limite: LimiteVentilacao | null;
  repouso?: boolean;
  antigo?: boolean;
}

export interface SituacaoDoAlvo {
  rotulo: string;
  tom: Tone;
  falta: string;
}

export interface AlvoMaisPerto {
  alvo: Alvo;
  falta: number;
}

const INICIO_DO_TERMOMETRO = 25;
const GRAUS_ACIMA_DO_LIGA_NO_TERMOMETRO = 10;
const GRAUS_PARA_AVISAR = 3;
const PORCENTO = 100;

export function situacao(a: Alvo): SituacaoDoAlvo {
  const { liga, desliga } = a.limite ?? { liga: null, desliga: null };
  if (a.antigo) return { rotulo: 'leitura antiga', tom: 'neutral', falta: 'sem leitura nova do Home Assistant' };
  if (a.repouso) return { rotulo: 'em repouso', tom: 'neutral', falta: 'disco parado, frio' };
  if (a.temperatura === null || liga === null) return { rotulo: 'sem leitura', tom: 'neutral', falta: '—' };
  if (a.temperatura >= liga) return { rotulo: 'liga as ventoinhas', tom: 'error', falta: 'acima do limite' };
  const falta = `faltam ${graus(liga - a.temperatura)} para ligar`;
  if (desliga !== null && a.temperatura >= desliga) return { rotulo: 'faixa de espera', tom: 'warning', falta };
  return { rotulo: 'frio', tom: 'success', falta };
}

function alvosDosHds(v: VentilacaoAgora, discos: ServidorDisco[]): Alvo[] {
  const l = v.leitura;
  const hds = discos.filter((d) => d.tipo === 'hdd');
  if (hds.length === 0)
    return [
      {
        id: 'hds',
        nome: 'HDs',
        detalhe: 'o mais quente',
        temperatura: l.hds && l.hds > 0 ? l.hds : null,
        limite: l.limiteHds,
        repouso: l.hds === 0,
        antigo: v.desatualizado,
      },
    ];
  return hds.map((d) => ({
    id: `hd-${d.nome}`,
    nome: d.nome,
    detalhe: d.modelo ?? 'HD',
    temperatura: d.temperatura,
    limite: l.limiteHds,
    repouso: d.estadoTemperatura === 'repouso',
  }));
}

export function alvosDe(v: VentilacaoAgora, discos: ServidorDisco[]): Alvo[] {
  const l = v.leitura;
  return [
    ...alvosDosHds(v, discos),
    {
      id: 'nvme',
      nome: 'NVMe',
      detalhe: 'SSD do Docker e dos apps',
      temperatura: l.nvme,
      limite: l.limiteNvme,
      antigo: v.desatualizado,
    },
    {
      id: 'soc',
      nome: 'Processador (SoC)',
      detalhe: 'ponto mais quente',
      temperatura: l.soc,
      limite: l.limiteSoc,
      antigo: v.desatualizado,
    },
  ];
}

export function maisPerto(alvos: Alvo[]): AlvoMaisPerto | null {
  return alvos.reduce<AlvoMaisPerto | null>((melhor, a) => {
    if (a.antigo || a.repouso || a.temperatura === null || a.limite?.liga == null) return melhor;
    const falta = a.limite.liga - a.temperatura;
    return !melhor || falta < melhor.falta ? { alvo: a, falta } : melhor;
  }, null);
}

export function estadoTomada(t: string | undefined): { rotulo: string; tom: Tone } {
  if (t === 'on') return { rotulo: 'Ligadas', tom: 'info' };
  if (t === 'off') return { rotulo: 'Desligadas', tom: 'neutral' };
  if (t === 'unavailable') return { rotulo: 'Tomada fora do ar', tom: 'error' };
  return { rotulo: 'Desconhecido', tom: 'warning' };
}

interface CartaoDaTomada {
  rotulo: string;
  tom: Tone;
}

export function cartoesDaTomada(v: VentilacaoAgora | null): Record<'ventoinhas' | 'controle', CartaoDaTomada> {
  if (v?.desatualizado) {
    return {
      ventoinhas: { rotulo: 'Sem leitura', tom: 'warning' },
      controle: { rotulo: 'Sem leitura', tom: 'neutral' },
    };
  }
  return {
    ventoinhas: estadoTomada(v?.leitura.tomada),
    controle:
      v?.leitura.automatica === false ? { rotulo: 'Manual', tom: 'warning' } : { rotulo: 'Automático', tom: 'success' },
  };
}

export function posicaoNoTermometro(temperatura: number, liga: number): string {
  const fim = liga + GRAUS_ACIMA_DO_LIGA_NO_TERMOMETRO;
  const parte = ((temperatura - INICIO_DO_TERMOMETRO) / (fim - INICIO_DO_TERMOMETRO)) * PORCENTO;
  return `${Math.min(PORCENTO, Math.max(0, parte))}%`;
}

export function porcentagemLigadaHoje(v: VentilacaoAgora): number | null {
  if (v.minutosComDadosHoje <= 0) return null;
  return Math.round((v.minutosLigadaHoje / v.minutosComDadosHoje) * PORCENTO);
}

export function tomDoMaisPerto(perto: AlvoMaisPerto | null): Tone {
  if (!perto) return 'neutral';
  if (perto.falta <= 0) return 'error';
  return perto.falta <= GRAUS_PARA_AVISAR ? 'warning' : 'success';
}

export function valorDoMaisPerto(perto: AlvoMaisPerto | null): string {
  if (!perto) return '—';
  return perto.falta <= 0 ? 'Acima do limite' : `Faltam ${graus(perto.falta)}`;
}

export function rodapeDoControle(precisa: boolean | null | undefined): string | undefined {
  if (precisa === null || precisa === undefined) return undefined;
  return precisa ? 'o HA quer as ventoinhas ligadas' : 'o HA quer as ventoinhas desligadas';
}

export function rodapeDasVentoinhas(v: VentilacaoAgora | null, hoje: string): string | undefined {
  if (v?.desatualizado) return `sem leitura do Home Assistant ${relativo(v.recebidoEm)}`;
  if (!v?.desde) return undefined;
  const dia = v.desde.slice(0, 10);
  const deOutroDia = dia === hoje ? '' : ` de ${formatDateBR(dia)}`;
  return `desde ${hora(v.desde)}${deOutroDia} (${relativo(v.desde)})`;
}
