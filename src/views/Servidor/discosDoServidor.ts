import type { Tone } from '../../styles/tokens';
import type { PrevisaoDeDisco, ServidorAgora, ServidorDisco, ServidorEstatisticas } from '../../types/servidor';
import { discosEnchendo, textoDoEnchimento } from '../../lib/servidor';
import { bytes, tomTemperaturaDisco } from './formatos';

type LeituraDosDiscos = Pick<ServidorAgora, 'discos' | 'discosForaDoAr' | 'discosConferidos'>;

export interface AvisoDeDisco {
  gravidade: 'error' | 'warning';
  texto: string;
}

const SEM_CONFERIR: AvisoDeDisco = {
  gravidade: 'warning',
  texto:
    'Não deu para conferir os discos do host: a lista pode estar incompleta. Verifique: systemctl status casa-monitor-smart.timer',
};
const SEM_CALCULAR_PREVISAO: AvisoDeDisco = {
  gravidade: 'warning',
  texto: 'Não deu para calcular agora quando os discos enchem.',
};
const DO_MAIS_GRAVE_AO_MAIS_LEVE: Tone[] = ['error', 'warning', 'success'];

function resumoDoSmart(discos: ServidorDisco[], todosPresentes: boolean): string | null {
  const comSmart = discos.filter((d) => d.saude);
  const criticos = comSmart.filter((d) => d.saude?.situacao === 'critica').length;
  const atencao = comSmart.filter((d) => d.saude?.situacao === 'atencao').length;
  const problemas = [
    criticos > 0 && `${criticos} crítico${criticos > 1 ? 's' : ''}`,
    atencao > 0 && `${atencao} em atenção`,
  ].filter(Boolean);
  if (problemas.length > 0) return `SMART: ${problemas.join(' · ')}`;
  return comSmart.length > 0 && todosPresentes ? 'SMART: todos saudáveis' : null;
}

export function resumoDosDiscos(leitura: LeituraDosDiscos | null): string | null {
  if (!leitura) return null;
  const fora = leitura.discosForaDoAr.length;
  const partes = [
    fora > 0 && `${fora} fora do ar`,
    !leitura.discosConferidos && 'sem conferir os discos',
    resumoDoSmart(leitura.discos, fora === 0 && leitura.discosConferidos),
  ].filter(Boolean);
  return partes.length > 0 ? partes.join(' · ') : null;
}

export function avisosDosDiscos(
  leitura: LeituraDosDiscos | null,
  previsoes: PrevisaoDeDisco[],
  erroPrevisoes: string | null = null,
): AvisoDeDisco[] {
  const fora = (leitura?.discosForaDoAr ?? []).map(({ nome, caminho }): AvisoDeDisco => ({
    gravidade: 'error',
    texto: `${nome} fora do ar: não está montado em ${caminho} ou não responde.`,
  }));
  const enchendo = discosEnchendo(previsoes).map((d): AvisoDeDisco => ({
    gravidade: 'warning',
    texto: `${textoDoEnchimento(d)}: cresce ${bytes(d.crescimentoPorDia)} por dia.`,
  }));
  return [
    ...fora,
    ...(leitura && !leitura.discosConferidos ? [SEM_CONFERIR] : []),
    ...enchendo,
    ...(erroPrevisoes ? [SEM_CALCULAR_PREVISAO] : []),
  ];
}

export function tomDoPicoDosDiscos({
  discoTemperaturaMax,
  hdTemperaturaMax,
}: Pick<ServidorEstatisticas, 'discoTemperaturaMax' | 'hdTemperaturaMax'>): Tone {
  const tons = [tomTemperaturaDisco(discoTemperaturaMax, 'nvme'), tomTemperaturaDisco(hdTemperaturaMax, 'hdd')];
  return DO_MAIS_GRAVE_AO_MAIS_LEVE.find((tom) => tons.includes(tom)) ?? 'neutral';
}
