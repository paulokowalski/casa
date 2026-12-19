import { useMemo } from 'react';
import { Box, Skeleton, Stack, Typography } from '@mui/material';
import { SectionCard } from '../../components/ui/SectionCard';
import { EmptyState } from '../../components/ui/EmptyState';
import { useGestaoCartao } from '../../contexts/GestaoCartaoContext';
import { calcularProximosMeses } from '../../lib/financas/proximosMeses';
import { palette, tones } from '../../styles/tokens';
import { formatCurrency } from '../../utils/format';
import { LegendaGrafico } from '../../components/charts/LegendaGrafico';
import { Grade } from '../../components/ui/Grade';
import { livreDeParcelas } from './indicadores';
import {
  COR_LIVRE,
  COR_PARCELAS,
  rodapeDaMedia,
  rodapeDasCompras,
  rodapeDoMaisPesado,
  subtituloDosProximos,
  valorDoMaisPesado,
} from './textosDosProximosMeses';
import { GraficoDosProximosMeses } from './GraficoDosProximosMeses';
import { FimDosParcelamentos } from './FimDosParcelamentos';

function Numero({ rotulo, valor, rodape }: Readonly<{ rotulo: string; valor: string; rodape: string }>) {
  return (
    <Box sx={{ border: `1px solid ${palette.gray[200]}`, borderRadius: 2.5, px: 1.75, py: 1.5, minWidth: 0 }}>
      <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 500, display: 'block' }}>
        {rotulo}
      </Typography>
      <Typography sx={{ fontSize: { xs: '1.0625rem', md: '1.25rem' }, fontWeight: 600, mt: 0.5 }} noWrap>
        {valor}
      </Typography>
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
        {rodape}
      </Typography>
    </Box>
  );
}

export function ProximosMeses() {
  const { proximos, orcamento } = useGestaoCartao();

  const d = useMemo(() => (proximos ? calcularProximosMeses(proximos, orcamento) : null), [proximos, orcamento]);

  const livre = livreDeParcelas(d);

  return (
    <SectionCard title="Próximos 12 meses no cartão" subtitle={subtituloDosProximos(d)}>
      {!d ? (
        <Skeleton variant="rounded" height={380} />
      ) : d.comprometido === 0 ? (
        <EmptyState message="Nenhuma parcela assumida para os próximos 12 meses." />
      ) : (
        <>
          <Grade colunas={{ xs: 2, md: 4 }} sx={{ gap: 1.5 }}>
            <Numero
              rotulo="Já comprometido em 12 meses"
              valor={formatCurrency(d.comprometido)}
              rodape={rodapeDasCompras(d.qtdCompras)}
            />
            <Numero rotulo="Média por mês" valor={formatCurrency(d.media)} rodape={rodapeDaMedia(d)} />
            <Numero rotulo="Mês mais pesado" valor={valorDoMaisPesado(d)} rodape={rodapeDoMaisPesado(d)} />
            <Numero rotulo="Cartão livre de parcelas" valor={livre.valor} rodape={livre.rodape} />
          </Grade>

          <Stack direction="row" spacing={2} sx={{ flexWrap: 'wrap', mt: 2.25 }}>
            <LegendaGrafico cor={COR_PARCELAS} texto="Parcelas do mês" />
            {d.orcamento && (
              <>
                <LegendaGrafico cor={COR_LIVRE.fill} texto="Livre para compras novas" contorno={COR_LIVRE.stroke} />
                <LegendaGrafico cor={tones.error.solid} texto="Orçamento mensal" tracejado />
              </>
            )}
          </Stack>

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1fr) 300px' },
              gap: 3,
              mt: 1.5,
            }}
          >
            <GraficoDosProximosMeses d={d} />

            <FimDosParcelamentos d={d} />
          </Box>
        </>
      )}
    </SectionCard>
  );
}
