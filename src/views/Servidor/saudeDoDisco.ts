import type { Tone } from '../../styles/tokens';
import type { AlertaDisco, SaudeDisco, ServidorDisco } from '../../types/servidor';
import { bytes, graus } from './formatos';

type Nvme = NonNullable<SaudeDisco['nvme']>;

const HORAS_NO_DIA = 24;
const DIAS_PARA_CONTAR_EM_MESES = 60;
const DIAS_NO_MES = 30.44;
const MESES_NO_ANO = 12;
const DESGASTE_DE_AVISO = 80;
const DESGASTE_TOTAL = 100;

const TIPO: Record<string, string> = { nvme: 'NVMe', ssd: 'SSD', hdd: 'HD' };

const PREFIXO_DO_ALERTA: Record<AlertaDisco['nivel'], string> = {
  critico: 'Crítico: ',
  atencao: 'Atenção: ',
  info: 'Info: ',
};

function plural(quantidade: number, singular: string, varios: string): string {
  return `${quantidade} ${quantidade > 1 ? varios : singular}`;
}

export function idade(horas: number | null): string | null {
  if (horas === null) return null;
  const dias = horas / HORAS_NO_DIA;
  if (dias < DIAS_PARA_CONTAR_EM_MESES) return `${Math.round(dias)} dias`;
  const meses = Math.round(dias / DIAS_NO_MES);
  const anos = Math.floor(meses / MESES_NO_ANO);
  const resto = meses % MESES_NO_ANO;
  if (anos === 0) return `${meses} meses`;
  const mesesQueSobram = resto ? ` e ${plural(resto, 'mês', 'meses')}` : '';
  return `${plural(anos, 'ano', 'anos')}${mesesQueSobram}`;
}

export function inteiro(v: number | null | undefined): string {
  return v === null || v === undefined ? '—' : v.toLocaleString('pt-BR');
}

export function subtituloDoDisco(disco: ServidorDisco): string {
  return [disco.tipo ? TIPO[disco.tipo] : null, disco.modelo, bytes(disco.total, 0)].filter(Boolean).join(' · ');
}

export function temperaturaAgora(disco: ServidorDisco): string {
  if (disco.temperatura !== null) return graus(disco.temperatura);
  return disco.estadoTemperatura === 'repouso' ? 'em repouso' : '—';
}

export function textoDoLimite(s: SaudeDisco): string {
  const absoluto = s.temperaturaLimiteAbsoluto !== null ? ` · absoluto ${graus(s.temperaturaLimiteAbsoluto)}` : '';
  return `${graus(s.temperaturaLimite)}${absoluto}`;
}

export function textoDaTemperaturaDaVida(s: SaudeDisco): string {
  const minima = s.temperaturaMinVida !== null ? graus(s.temperaturaMinVida) : '—';
  return `${minima} / ${graus(s.temperaturaMaxVida)}`;
}

export function textoDoTempoLigado(horas: number): string {
  const anos = idade(horas);
  return `${inteiro(horas)} h${anos ? ` (${anos})` : ''}`;
}

export function tomDoDesgaste(desgaste: number): Tone {
  if (desgaste >= DESGASTE_TOTAL) return 'error';
  return desgaste >= DESGASTE_DE_AVISO ? 'warning' : 'success';
}

export function textoDaReserva(nvme: Nvme): string {
  const minima = nvme.reservaMinima !== null ? ` (mín. ${nvme.reservaMinima}%)` : '';
  return `${nvme.reservaDisponivel}%${minima}`;
}

export function prefixoDoAlerta(nivel: AlertaDisco['nivel']): string {
  return PREFIXO_DO_ALERTA[nivel];
}
