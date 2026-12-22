import { Link as RouterLink } from 'react-router-dom';
import { Box, Button, Skeleton, Typography } from '@mui/material';
import { ValorAnimado } from '../../components/ui/ValorAnimado';
import { TrendPill } from '../../components/ui/StatusPill';
import type { DadosDoPainel } from './useDashboardData';
import { kwh } from './formatos';
import { comparacaoComAMedia, detalheNaLinha, detalhesDoSolar } from './painel/cartaoSolar';
import { ehNoite } from './painel/ceu';
import { estiloBotaoSolar, estiloDoCeu, fundoSolar } from './estiloSolar';
import { Estrelas, GraficoSolar, SolarSemCurva, TituloSolar } from './PartesDoSolar';

export function SolarHoje({
  d,
  celular,
  aoTentar,
}: Readonly<{ d: DadosDoPainel; celular: boolean; aoTentar: () => void }>) {
  const hoje = d.solarHoje;
  const agora = new Date();
  const minutosAgora = agora.getHours() * 60 + agora.getMinutes();
  const noite = ehNoite(minutosAgora);
  const carregando = d.hojeStatus === 'loading';
  const ratioHoje = comparacaoComAMedia(hoje, d.solarMes);
  const semCurva = !carregando && (!hoje || hoje.curva.length === 0);
  const falhou = d.hojeStatus === 'erro' && !hoje;

  if (semCurva)
    return <SolarSemCurva hoje={hoje} falhou={falhou} noite={noite} celular={celular} aoTentar={aoTentar} />;

  const detalhes = detalhesDoSolar(hoje);

  return (
    <Box
      component="section"
      aria-label="Geração solar hoje"
      sx={{
        ...estiloDoCeu(noite),
        display: 'grid',
        gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1fr) auto' },
        gridTemplateAreas: { xs: '"numero" "grafico" "detalhes"', md: '"numero detalhes" "grafico grafico"' },
        columnGap: 3,
      }}
    >
      {noite && <Estrelas />}
      <Box
        sx={{
          gridArea: 'numero',
          px: { xs: 2.25, md: 3 },
          pt: { xs: 2, md: 2.5 },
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
                fontSize: { xs: '2.5rem', md: '3.25rem' },
                fontWeight: 700,
                lineHeight: 1.05,
                letterSpacing: '-0.03em',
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
        sx={{ gridArea: 'grafico', height: { xs: 150, md: 190 }, mt: { md: -3 }, minWidth: 0, position: 'relative' }}
      >
        <Box sx={{ position: 'absolute', inset: 0 }}>
          <GraficoSolar hoje={carregando ? null : hoje} minutosAgora={minutosAgora} />
        </Box>
      </Box>
      <Box
        sx={{
          gridArea: 'detalhes',
          px: { xs: 2.25, md: 3 },
          pt: { xs: 0.5, md: 2.5 },
          pb: { xs: 2, md: 0 },
          zIndex: 1,
          position: 'relative',
          display: 'flex',
          flexDirection: { xs: 'row', md: 'column' },
          alignItems: { xs: 'center', md: 'flex-end' },
          justifyContent: 'space-between',
          gap: 1,
        }}
      >
        {detalhes.length > 0 && (
          <Box
            sx={{
              display: 'flex',
              flexDirection: { xs: 'row', md: 'column' },
              alignItems: { md: 'flex-end' },
              gap: { xs: 0.75, md: 0.25 },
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
