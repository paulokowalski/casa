import { Box, type BoxProps, type Breakpoint } from '@mui/material';

type Colunas = number | Partial<Record<Breakpoint, number>>;

interface GradeProps extends BoxProps {
  /** Quantas colunas iguais; por tamanho de tela, ex.: { xs: 2, md: 4 }. */
  colunas: Colunas;
}

const repetir = (n: number) => `repeat(${n}, minmax(0, 1fr))`;

/**
 * Grade de colunas do mesmo tamanho (cartões de números, campos de formulário, listas). As colunas podem encolher
 * abaixo do conteúdo (minmax(0, 1fr)), então um texto longo quebra em vez de alargar a grade.
 */
export function Grade({ colunas, sx, ...rest }: Readonly<GradeProps>) {
  const gridTemplateColumns =
    typeof colunas === 'number'
      ? repetir(colunas)
      : Object.fromEntries(Object.entries(colunas).map(([tela, n]) => [tela, repetir(n)]));
  return <Box {...rest} sx={[{ display: 'grid', gridTemplateColumns }, ...(Array.isArray(sx) ? sx : [sx])]} />;
}
