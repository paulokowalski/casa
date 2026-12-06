import { Link as RouterLink } from 'react-router-dom';
import { Box, Button, Skeleton, Typography, alpha } from '@mui/material';
import WbSunnyOutlinedIcon from '@mui/icons-material/WbSunnyOutlined';
import { Area, AreaChart, ReferenceDot, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from 'recharts';
import { ValorAnimado } from '../../components/ui/ValorAnimado';
import { TrendPill } from '../../components/ui/StatusPill';
import { corDoAssunto, animacao, text, levantaAoPassar } from '../../styles/tokens';
import { useDashboardData } from './useDashboardData';
import { kwh, kw } from './formatos';
import { tooltipProps } from '../../components/charts/chartTheme';

/** Destaque do Início: a geração de hoje num cartão âmbar (cor de Casa), com a curva de potência do dia. */
const tintaSolar = text.inverse;
const fundoSolar = alpha(text.inverse, 0.12);

const estiloCartaoSolar = {
  position: 'relative',
  overflow: 'hidden',
  borderRadius: 6,
  bgcolor: corDoAssunto.casa,
  color: tintaSolar,
  animation: animacao.entrada,
  ...levantaAoPassar,
  // tem gráfico dentro: sem o scale do toque, que faz o Recharts recalcular a escala em loop no Safari (React #185)
  '&:active': { transform: 'none' },
} as const;

const estiloBotaoSolar = {
  color: tintaSolar,
  bgcolor: fundoSolar,
  fontWeight: 700,
  px: 1.5,
  whiteSpace: 'nowrap',
  '&:hover': { bgcolor: alpha(text.inverse, 0.2) },
} as const;

function TituloSolar() {
  return (
    <Typography
      component="h2"
      sx={{
        fontSize: { xs: '0.6875rem', md: '0.75rem' },
        fontWeight: 800,
        letterSpacing: '0.06em',
        textTransform: 'uppercase',
      }}
    >
      Geração solar hoje
    </Typography>
  );
}

function SolGirando() {
  return (
    <WbSunnyOutlinedIcon
      aria-hidden="true"
      sx={{
        position: 'absolute',
        right: -28,
        top: -28,
        fontSize: 120,
        opacity: 0.16,
        animation: 'casa-gira 18s linear infinite',
      }}
    />
  );
}

export function SolarHoje({
  d,
  celular,
  aoTentar,
}: Readonly<{ d: ReturnType<typeof useDashboardData>; celular: boolean; aoTentar: () => void }>) {
  const hoje = d.solarHoje;
  const carregando = d.hojeStatus === 'loading';
  const ratioHoje = hoje?.kwh != null && d.solarMes?.mediaDiaria ? hoje.kwh / d.solarMes.mediaDiaria - 1 : null;
  const semCurva = !carregando && (!hoje || hoje.curva.length === 0);
  const falhou = d.hojeStatus === 'erro' && !hoje;

  if (semCurva)
    return (
      <Box
        component="section"
        aria-label="Geração solar hoje"
        sx={{
          ...estiloCartaoSolar,
          px: { xs: 2.25, md: 3 },
          py: 1.75,
          display: 'flex',
          alignItems: 'center',
          gap: 1.5,
          flexWrap: 'wrap',
        }}
      >
        <SolGirando />
        <Box sx={{ flex: '1 1 200px', minWidth: 0, position: 'relative' }}>
          <TituloSolar />
          <Typography sx={{ fontWeight: 600 }}>
            {falhou ? 'Não foi possível carregar a geração de hoje.' : 'Nenhuma leitura de potência hoje ainda.'}
            {!falhou && hoje?.kwh != null ? ` Até agora: ${kwh(hoje.kwh)}.` : ''}
          </Typography>
        </Box>
        {falhou ? (
          <Button size="small" onClick={aoTentar} sx={{ ...estiloBotaoSolar, position: 'relative' }}>
            Tentar de novo
          </Button>
        ) : (
          <Button component={RouterLink} to="/energia" size="small" sx={{ ...estiloBotaoSolar, position: 'relative' }}>
            {celular ? 'Ver mais' : 'Ver Energia Solar'}
          </Button>
        )}
      </Box>
    );

  const detalhes = hoje?.pico
    ? [`Pico ${kw(hoje.pico.potencia)} às ${hoje.pico.horario}`, hoje.agora ? `Agora ${kw(hoje.agora.potencia)}` : null]
    : [];

  const grafico =
    carregando || !hoje ? (
      <Skeleton variant="rounded" height="100%" sx={{ bgcolor: fundoSolar }} />
    ) : (
      <ResponsiveContainer width="100%" height="100%" debounce={50}>
        <AreaChart data={hoje.curva} margin={{ top: 8, right: 6, left: 6, bottom: 0 }}>
          <defs>
            <linearGradient id="dashSolar" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={tintaSolar} stopOpacity={0.22} />
              <stop offset="100%" stopColor={tintaSolar} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <XAxis
            dataKey="horario"
            hide={celular}
            height={18}
            tick={{ fill: tintaSolar, fontSize: 11, fontWeight: 600 }}
            tickLine={false}
            axisLine={false}
            minTickGap={40}
          />
          <YAxis hide />
          <RTooltip {...tooltipProps} formatter={(v) => [kw(Number(v)), 'Potência']} />
          <Area
            type="monotone"
            dataKey="potencia"
            stroke={tintaSolar}
            strokeWidth={3}
            fill="url(#dashSolar)"
            animationDuration={1400}
          />
          {hoje.pico && (
            <ReferenceDot
              x={hoje.pico.horario}
              y={hoje.pico.potencia}
              r={5}
              fill={corDoAssunto.casa}
              stroke={tintaSolar}
              strokeWidth={3}
            />
          )}
        </AreaChart>
      </ResponsiveContainer>
    );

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
        <Box sx={{ position: 'absolute', inset: 0 }}>{grafico}</Box>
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
            {detalhes
              .filter((t): t is string => Boolean(t))
              .map((t, i) => (
                <Typography key={t} sx={{ fontWeight: 600, fontSize: { xs: '0.8125rem', md: '0.875rem' } }}>
                  {celular && i > 0 ? `· ${t.toLowerCase()}` : t}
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
