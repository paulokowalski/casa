import { Link as RouterLink } from 'react-router-dom';
import { Box, Button, Skeleton, Typography } from '@mui/material';
import { ValorAnimado } from '../../components/ui/ValorAnimado';
import { TrendPill } from '../../components/ui/StatusPill';
import type { DadosDoPainel } from './useDashboardData';
import { kwh } from './formatos';
import { comparacaoComAMedia, detalheNaLinha, detalhesDoSolar } from './painel/cartaoSolar';
import { estiloBotaoSolar, estiloCartaoSolar, fundoSolar } from './estiloSolar';
import { GraficoSolar, SolarSemCurva, SolGirando, TituloSolar } from './PartesDoSolar';

export function SolarHoje({
  d,
  celular,
  aoTentar,
}: Readonly<{ d: DadosDoPainel; celular: boolean; aoTentar: () => void }>) {
  const hoje = d.solarHoje;
  const carregando = d.hojeStatus === 'loading';
  const ratioHoje = comparacaoComAMedia(hoje, d.solarMes);
  const semCurva = !carregando && (!hoje || hoje.curva.length === 0);
  const falhou = d.hojeStatus === 'erro' && !hoje;

  if (semCurva) return <SolarSemCurva hoje={hoje} falhou={falhou} celular={celular} aoTentar={aoTentar} />;

  const detalhes = detalhesDoSolar(hoje);

  return (
    <Box
      component="section"
      aria-label="Geração solar hoje"
      sx={{
        ...estiloCartaoSolar,
        px: { xs: 2.25, md: 3 },
        py: { xs: 2, md: 2.5 },
        display: 'grid',
        gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(210px, auto) minmax(0, 1fr) auto' },
        gridTemplateAreas: { xs: '"numero" "grafico" "detalhes"', md: '"numero grafico detalhes"' },
        alignItems: 'center',
        columnGap: 3,
        rowGap: 1,
      }}
    >
      <SolGirando />
      <Box
        sx={{
          gridArea: 'numero',
          position: 'relative',
          minWidth: 0,
          display: 'flex',
          flexDirection: { xs: 'row', md: 'column' },
          alignItems: { xs: 'flex-start', md: 'flex-start' },
          justifyContent: 'space-between',
          gap: 1,
        }}
      >
        <Box sx={{ minWidth: 0 }}>
          <TituloSolar />
          {carregando ? (
            <Skeleton width={180} height={52} sx={{ bgcolor: fundoSolar }} />
          ) : (
            <Typography
              component="p"
              sx={{
                fontFamily: (t) => t.typography.h1.fontFamily,
                fontSize: { xs: '2.25rem', md: '2.75rem' },
                fontWeight: 800,
                lineHeight: 1.05,
                letterSpacing: '-0.02em',
              }}
            >
              <ValorAnimado valor={hoje?.kwh != null ? kwh(hoje.kwh) : '—'} />
            </Typography>
          )}
        </Box>
        {ratioHoje !== null && (
          <Box sx={{ mt: { xs: 0.5, md: 0 } }}>
            <TrendPill value={ratioHoje} positiveIsGood suffix={celular ? 'vs média' : 'vs média do mês'} />
          </Box>
        )}
      </Box>
      {/* Wrapper absoluto: o tamanho do gráfico não entra no cálculo das colunas da grade (no Safari isso
          virava um ciclo de redimensionamento no ResponsiveContainer → React #185). */}
      <Box
        sx={{ gridArea: 'grafico', height: { xs: 80, md: 112 }, minWidth: 0, position: 'relative', overflow: 'hidden' }}
      >
        <Box sx={{ position: 'absolute', inset: 0 }}>
          <GraficoSolar hoje={carregando ? null : hoje} celular={celular} />
        </Box>
      </Box>
      <Box
        sx={{
          gridArea: 'detalhes',
          position: 'relative',
          display: 'flex',
          flexDirection: { xs: 'row', md: 'column' },
          alignItems: { xs: 'center', md: 'flex-start' },
          justifyContent: 'space-between',
          gap: 1,
        }}
      >
        {detalhes.length > 0 && (
          <Box
            sx={{
              display: 'flex',
              flexDirection: { xs: 'row', md: 'column' },
              gap: { xs: 0.75, md: 0.5 },
              flexWrap: 'wrap',
            }}
          >
            {detalhes.map((t, i) => (
              <Typography key={t} sx={{ fontWeight: 600, fontSize: { xs: '0.8125rem', md: '0.875rem' } }}>
                {detalheNaLinha(t, i, celular)}
              </Typography>
            ))}
          </Box>
        )}
        <Button component={RouterLink} to="/energia" size="small" sx={{ ...estiloBotaoSolar, mt: { md: 0.5 } }}>
          {celular ? 'Ver mais' : 'Ver Energia Solar'}
        </Button>
      </Box>
    </Box>
  );
}
