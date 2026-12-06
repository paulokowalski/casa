import type { ReactNode } from 'react';
import { Box, Stack, Typography } from '@mui/material';
import { palette } from '../../styles/tokens';

export interface SegmentoBarra {
  valor: number;
  cor: string;
  /** Cor do contorno tracejado (parte prevista, que ainda não foi gasta). */
  tracejado?: string;
  dica?: string;
}

export interface LinhaBarra {
  chave: string | number;
  rotulo: ReactNode;
  segmentos: SegmentoBarra[];
  /** O que vai à direita da barra (total, sobra). */
  valor: ReactNode;
}

interface BarrasPorMesProps {
  linhas: LinhaBarra[];
  /** Valor que ocupa a barra inteira. */
  escala: number;
  larguraValor?: number;
  'aria-label'?: string;
}

/** Versão do gráfico de barras por mês para o celular: uma linha por mês, com a barra empilhada deitada. */
export function BarrasPorMes({ linhas, escala, larguraValor = 72, ...rest }: Readonly<BarrasPorMesProps>) {
  const pct = (v: number) => `${(v / (escala || 1)) * 100}%`;
  return (
    <Stack component="ul" spacing={1} sx={{ listStyle: 'none', m: 0, p: 0 }} {...rest}>
      {linhas.map((l) => (
        <Box
          component="li"
          key={l.chave}
          sx={{
            display: 'grid',
            gridTemplateColumns: `48px minmax(0, 1fr) ${larguraValor}px`,
            alignItems: 'center',
            gap: 1,
          }}
        >
          <Typography variant="caption" color="text.secondary">
            {l.rotulo}
          </Typography>
          <Stack
            direction="row"
            sx={{ height: 14, borderRadius: '4px', overflow: 'hidden', bgcolor: palette.gray[50] }}
          >
            {l.segmentos
              .filter((s) => s.valor > 0)
              .map((s, i) => (
                <Box
                  key={i}
                  title={s.dica}
                  sx={{
                    width: pct(s.valor),
                    bgcolor: s.cor,
                    ...(s.tracejado && { border: `1px dashed ${s.tracejado}`, boxSizing: 'border-box' }),
                  }}
                />
              ))}
          </Stack>
          <Box sx={{ textAlign: 'right', lineHeight: 1.25 }}>{l.valor}</Box>
        </Box>
      ))}
    </Stack>
  );
}
