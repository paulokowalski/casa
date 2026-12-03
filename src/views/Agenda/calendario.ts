import type { AlertaAgenda, TipoItemAgenda } from '../../types/agenda';
import { chartPalette, palette } from '../../styles/tokens';

export const DIAS_SEMANA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

export const COR_TIPO: Record<TipoItemAgenda, string> = {
  COMPROMISSO: palette.brand[500],
  CONTA: palette.warning[500],
  FATURA: palette.error[500],
  CONSULTA: palette.info[500],
  VACINA: palette.success[500],
  MESVERSARIO: chartPalette[0],
  GOOGLE: chartPalette[1],
  FERIADO: chartPalette[6],
};

export const ROTULO_TIPO: Record<TipoItemAgenda, string> = {
  COMPROMISSO: 'Compromisso',
  CONTA: 'Conta',
  FATURA: 'Fatura',
  CONSULTA: 'Consulta',
  VACINA: 'Vacina',
  MESVERSARIO: 'Mêsversário',
  GOOGLE: 'Google Agenda',
  FERIADO: 'Feriado',
};

export const ehExterno = (link: string) => /^https?:\/\//.test(link);

export const ROTULO_ALERTA: Record<AlertaAgenda, string> = {
  NENHUM: 'Sem alerta',
  NA_HORA: 'Na hora',
  UMA_HORA_ANTES: '1 hora antes',
  NO_DIA: 'No dia, às 8h (1 h antes se for antes das 9h)',
  NA_VESPERA: 'Na véspera, às 19h',
};

export const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const hojeIso = () => iso(new Date());

export function grade(ano: number, mes: number): string[] {
  const inicio = new Date(ano, mes, 1 - new Date(ano, mes, 1).getDay());
  return Array.from({ length: 42 }, (_, i) =>
    iso(new Date(inicio.getFullYear(), inicio.getMonth(), inicio.getDate() + i)),
  );
}

export const hora = (h: string | null | undefined) => (h ? h.slice(0, 5) : null);

export function dataLonga(d: string): string {
  const [a, m, dia] = d.split('-').map(Number);
  const texto = new Date(a, m - 1, dia).toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

export function diaMes(d: string): string {
  return `${d.slice(8, 10)}/${d.slice(5, 7)}`;
}

/** Os dias (aaaa-mm-dd) de um período, de `de` até `ate`, inclusive. */
export function diasDoPeriodo(de: string, ate: string): string[] {
  const [a, m, d] = de.split('-').map(Number);
  return Array.from({ length: Math.max(0, diasEntre(de, ate)) + 1 }, (_, i) => iso(new Date(a, m - 1, d + i)));
}

export function diasEntre(de: string, ate: string): number {
  const [a1, m1, d1] = de.split('-').map(Number);
  const [a2, m2, d2] = ate.split('-').map(Number);
  return Math.round((Date.UTC(a2, m2 - 1, d2) - Date.UTC(a1, m1 - 1, d1)) / 86_400_000);
}

export function quando(dias: number): string {
  if (dias === 0) return 'hoje';
  if (dias === 1) return 'amanhã';
  if (dias === -1) return 'ontem';
  return dias > 0 ? `em ${dias} dias` : `há ${-dias} dias`;
}
