import { Link as RouterLink } from 'react-router-dom';
import { Box, Button, Skeleton, Typography } from '@mui/material';
import WbSunnyOutlinedIcon from '@mui/icons-material/WbSunnyOutlined';
import { Area, AreaChart, ReferenceDot, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from 'recharts';
import { corDoAssunto } from '../../styles/tokens';
import { tooltipProps } from '../../components/charts/chartTheme';
import type { SolarHoje } from './painel/tipos';
import { textoSemCurva } from './painel/cartaoSolar';
import { kw } from './formatos';
import { estiloBotaoSolar, estiloCartaoSolar, fundoSolar, tintaSolar } from './estiloSolar';

export function TituloSolar() {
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

export function SolGirando() {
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

export function SolarSemCurva({
  hoje,
  falhou,
  celular,
  aoTentar,
}: Readonly<{ hoje: SolarHoje | null; falhou: boolean; celular: boolean; aoTentar: () => void }>) {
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
        <Typography sx={{ fontWeight: 600 }}>{textoSemCurva(hoje, falhou)}</Typography>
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
}

export function GraficoSolar({ hoje, celular }: Readonly<{ hoje: SolarHoje | null; celular: boolean }>) {
  if (!hoje) return <Skeleton variant="rounded" height="100%" sx={{ bgcolor: fundoSolar }} />;
  return (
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
}
