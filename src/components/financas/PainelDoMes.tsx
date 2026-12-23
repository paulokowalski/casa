import type { ReactNode } from 'react';
import { Box, Paper, Skeleton, Stack, Typography } from '@mui/material';
import type { FatiaDoMes } from '../../lib/financas/fatiasDoMes';
import { animacao, chartPalette, palette, preenchimento } from '../../styles/tokens';
import { Grade } from '../ui/Grade';
import { ValorAnimado } from '../ui/ValorAnimado';

export interface NumeroDoMes {
  id: FatiaDoMes['id'] | 'aPagar';
  rotulo: string;
  valor: string;
  rodape: ReactNode;
  negativo?: boolean;
}

interface PainelDoMesProps {
  rotulo: string;
  total: string;
  rodapeDoTotal: ReactNode;
  fatias: FatiaDoMes[];
  numeros: NumeroDoMes[];
  colunas: { xs: number; md?: number };
  carregando: boolean;
}

const COR_DA_FATIA: Record<FatiaDoMes['id'], string> = {
  contas: palette.brand[600],
  cartao: chartPalette[1],
  sobra: palette.gray[400],
};

const ALTURA_DE_UMA_LINHA = '1.45rem';
const ALTURA_DO_RODAPE_DO_NUMERO = { xs: '3.1rem', md: ALTURA_DE_UMA_LINHA };

interface RodapeProps {
  carregando: boolean;
  altura: string | typeof ALTURA_DO_RODAPE_DO_NUMERO;
  children: ReactNode;
}

function Rodape({ carregando, altura, children }: Readonly<RodapeProps>) {
  return (
    <Stack
      direction="row"
      spacing={0.75}
      sx={{
        mt: 0.5,
        minHeight: altura,
        flexWrap: 'wrap',
        alignItems: 'center',
        alignContent: 'flex-start',
        color: 'text.secondary',
        fontSize: '0.8125rem',
      }}
    >
      {carregando ? <Skeleton width={120} /> : children}
    </Stack>
  );
}

function Barra({ fatias }: Readonly<{ fatias: FatiaDoMes[] }>) {
  return (
    <Stack
      direction="row"
      spacing="3px"
      aria-hidden="true"
      sx={{ height: 18, my: 2.25, bgcolor: preenchimento.normal, borderRadius: '5px' }}
    >
      {fatias.map((f) => (
        <Box key={f.id} sx={{ width: `${f.percentual}%`, bgcolor: COR_DA_FATIA[f.id], borderRadius: '5px' }} />
      ))}
    </Stack>
  );
}

function Numero({ numero, carregando }: Readonly<{ numero: NumeroDoMes; carregando: boolean }>) {
  const { id, rotulo, valor, rodape, negativo } = numero;
  return (
    <Box sx={{ minWidth: 0 }}>
      <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
        {id !== 'aPagar' && (
          <Box
            aria-hidden="true"
            sx={{ width: 10, height: 10, borderRadius: '50%', flexShrink: 0, bgcolor: COR_DA_FATIA[id] }}
          />
        )}
        <Typography component="h3" variant="body2" color="text.secondary">
          {rotulo}
        </Typography>
      </Stack>
      <Typography
        component="p"
        sx={{
          mt: 0.25,
          fontSize: { xs: '1.0625rem', md: '1.1875rem' },
          fontWeight: 650,
          letterSpacing: '-0.02em',
          overflowWrap: 'anywhere',
          color: negativo ? 'error.main' : 'text.primary',
        }}
      >
        {carregando ? <Skeleton width="70%" /> : <ValorAnimado valor={valor} />}
      </Typography>
      <Rodape carregando={carregando} altura={ALTURA_DO_RODAPE_DO_NUMERO}>
        {rodape}
      </Rodape>
    </Box>
  );
}

export function PainelDoMes(props: Readonly<PainelDoMesProps>) {
  const { rotulo, total, rodapeDoTotal, fatias, numeros, colunas, carregando } = props;
  return (
    <Paper
      component="section"
      aria-label={rotulo}
      sx={{ borderRadius: '22px', p: { xs: 2, md: 3 }, minWidth: 0, animation: animacao.entrada }}
    >
      <Box sx={{ minWidth: 0 }}>
        <Typography component="h3" sx={{ fontWeight: 600, fontSize: '0.9375rem' }}>
          Total do mês
        </Typography>
        <Typography
          component="p"
          sx={{
            fontSize: { xs: '2.125rem', md: '2.75rem' },
            fontWeight: 700,
            lineHeight: 1.12,
            letterSpacing: '-0.03em',
          }}
        >
          {carregando ? <Skeleton width={220} /> : <ValorAnimado valor={total} />}
        </Typography>
        <Rodape carregando={carregando} altura={ALTURA_DE_UMA_LINHA}>
          {rodapeDoTotal}
        </Rodape>
      </Box>
      <Barra fatias={fatias} />
      <Grade colunas={colunas} sx={{ gap: 2 }}>
        {numeros.map((n) => (
          <Numero key={n.id} numero={n} carregando={carregando} />
        ))}
      </Grade>
    </Paper>
  );
}
