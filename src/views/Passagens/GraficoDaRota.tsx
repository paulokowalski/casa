import { useMemo, useState } from 'react';
import { Box, Button, Stack, Typography } from '@mui/material';
import { GraficoDePrecos } from '../../components/monitoramento/GraficoDePrecos';
import type { RotaPassagem, SeriePreco } from '../../types/passagens';
import { brl, dadosDoGrafico } from './apoio';

interface GraficoDaRotaProps {
  rota: Pick<RotaPassagem, 'precoAlvo' | 'validadeMinutos'>;
  series: SeriePreco[];
  porDia: boolean;
}

export function GraficoDaRota({ rota, series, porDia }: Readonly<GraficoDaRotaProps>) {
  const [comparando, setComparando] = useState(false);
  const podeComparar = series.length > 1;
  const comparar = comparando && podeComparar;
  const modo = comparar ? 'trechos' : 'melhor';
  const { validadeMinutos } = rota;
  const { pontos, linhas } = useMemo(
    () => dadosDoGrafico(series, { modo, porDia, validadeMinutos }),
    [series, modo, porDia, validadeMinutos],
  );

  return (
    <Box component="section" aria-label="Histórico de preços">
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', justifyContent: 'space-between', minHeight: 44 }}>
        <Typography variant="body1" component="h3" sx={{ fontWeight: 600 }}>
          {comparar ? 'Preço de cada trecho' : 'Melhor preço da rota'}
        </Typography>
        {podeComparar && (
          <Button
            size="small"
            variant={comparar ? 'contained' : 'outlined'}
            aria-pressed={comparar}
            onClick={() => setComparando(!comparar)}
            sx={{ flexShrink: 0 }}
          >
            Comparar trechos
          </Button>
        )}
      </Stack>
      <GraficoDePrecos
        dados={pontos}
        linhas={linhas}
        alvo={rota.precoAlvo}
        porDia={porDia}
        formatar={brl}
        nomeNaDica={(linha, ponto) => (typeof ponto?.trecho === 'string' ? ponto.trecho : linha.rotulo)}
      />
    </Box>
  );
}
