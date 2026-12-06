/** O Home Assistant envia uma leitura por minuto. */
export const ATUALIZAR_AGORA_MS = 60_000;
export const ATUALIZAR_HISTORICO_MS = 5 * 60_000;
export const DIAS_NO_GRAFICO = 30;

export const grade4 = {
  display: 'grid',
  gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(4, minmax(0, 1fr))' },
  gap: { xs: 2, md: 2.5 },
} as const;

export const gradeAlvos = {
  display: 'grid',
  gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', xl: 'repeat(4, minmax(0, 1fr))' },
  gap: { xs: 1.5, md: 2 },
} as const;

export const hora = (iso: string | null | undefined) => (iso ? iso.slice(11, 16) : '—');
export const grausEixo = (v: number) => `${v}°`;
export const horasEixo = (v: number) => `${v}h`;
