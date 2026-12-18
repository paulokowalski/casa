export const DOIS_POR_LINHA = {
  display: 'grid',
  gridTemplateColumns: { xs: '1fr', lg: 'repeat(2, minmax(0, 1fr))' },
  gap: { xs: 2, md: 2.5 },
} as const;
