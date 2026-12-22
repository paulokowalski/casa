import { useMemo } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Box, Button, Skeleton, Typography } from '@mui/material';
import { Area, AreaChart, ReferenceDot, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from 'recharts';
import { tooltipProps } from '../../components/charts/chartTheme';
import type { SolarHoje } from './painel/tipos';
import { minutosDoHorario } from '../../lib/energia';
import { textoSemCurva } from './painel/cartaoSolar';
import { curvaDoCeu, HORAS_DO_EIXO, horaDoEixo, janelaDoCeu, solNaCurva } from './painel/ceu';
import { kw } from './formatos';
import { corDoSol, estiloBotaoSolar, estiloDoCeu, fundoSolar, tintaSolar } from './estiloSolar';

export function TituloSolar() {
  return (
    <Typography
      component="h2"
      sx={{
        fontSize: '0.9375rem',
        fontWeight: 600,
      }}
    >
      Geração solar hoje
    </Typography>
  );
}

const ESTRELAS = Array.from({ length: 36 }, (_, i) => ({
  left: `${(i * 37.7) % 100}%`,
  top: `${(i * 23.3) % 55}%`,
  tamanho: i % 5 === 0 ? 2.5 : 1.5,
  opacity: 0.3 + (i % 4) * 0.15,
}));

export function Estrelas() {
  return (
    <Box aria-hidden="true" sx={{ position: 'absolute', inset: 0 }}>
      {ESTRELAS.map(({ left, top, tamanho, opacity }) => (
        <Box
          key={left}
          component="span"
          style={{ left, top, width: tamanho, height: tamanho, opacity }}
          sx={{ position: 'absolute', borderRadius: '50%', bgcolor: tintaSolar }}
        />
      ))}
    </Box>
  );
}

export function SolarSemCurva({
  hoje,
  falhou,
  noite,
  celular,
  aoTentar,
}: Readonly<{ hoje: SolarHoje | null; falhou: boolean; noite: boolean; celular: boolean; aoTentar: () => void }>) {
  return (
    <Box
      component="section"
      aria-label="Geração solar hoje"
      sx={{
        ...estiloDoCeu(noite),
        px: { xs: 2.25, md: 3 },
        py: 1.75,
        display: 'flex',
        alignItems: 'center',
        gap: 1.5,
        flexWrap: 'wrap',
      }}
    >
      {noite && <Estrelas />}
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

export function GraficoSolar({ hoje, minutosAgora }: Readonly<{ hoje: SolarHoje | null; minutosAgora: number }>) {
  const pontos = useMemo(() => curvaDoCeu(hoje?.curva ?? []), [hoje]);
  if (!hoje) return <Skeleton variant="rounded" height="100%" sx={{ bgcolor: fundoSolar }} />;
  const sol = solNaCurva(pontos, minutosAgora);
  return (
    <ResponsiveContainer width="100%" height="100%" debounce={50}>
      <AreaChart data={pontos} margin={{ top: 26, right: 0, left: 0, bottom: 6 }}>
        <defs>
          <linearGradient id="dashSolar" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={tintaSolar} stopOpacity={0.34} />
            <stop offset="100%" stopColor={tintaSolar} stopOpacity={0.03} />
          </linearGradient>
          <radialGradient id="brilhoDoSol">
            <stop offset="0%" stopColor={corDoSol} stopOpacity={0.9} />
            <stop offset="35%" stopColor={corDoSol} stopOpacity={0.35} />
            <stop offset="100%" stopColor={corDoSol} stopOpacity={0} />
          </radialGradient>
        </defs>
        <XAxis
          type="number"
          dataKey="minutos"
          domain={janelaDoCeu(pontos)}
          ticks={HORAS_DO_EIXO}
          tickFormatter={horaDoEixo}
          height={20}
          tick={{ fill: tintaSolar, fontSize: 12, fontWeight: 600 }}
          tickLine={false}
          axisLine={{ stroke: tintaSolar, strokeOpacity: 0.4 }}
          minTickGap={16}
        />
        <YAxis hide />
        <RTooltip
          {...tooltipProps}
          labelFormatter={(_rotulo, itens) => itens[0]?.payload.horario}
          formatter={(v) => [kw(Number(v)), 'Potência']}
        />
        <Area
          type="monotone"
          dataKey="potencia"
          stroke={tintaSolar}
          strokeWidth={2.5}
          fill="url(#dashSolar)"
          animationDuration={1400}
        />
        {hoje.pico && (
          <ReferenceDot
            x={minutosDoHorario(hoje.pico.horario)}
            y={hoje.pico.potencia}
            r={4}
            fill={tintaSolar}
            stroke="none"
          />
        )}
        {sol && (
          <ReferenceDot
            x={sol.minutos}
            y={sol.potencia}
            r={46}
            fill="url(#brilhoDoSol)"
            stroke="none"
            ifOverflow="visible"
          />
        )}
        {sol && (
          <ReferenceDot x={sol.minutos} y={sol.potencia} r={11} fill={corDoSol} stroke="none" ifOverflow="visible" />
        )}
      </AreaChart>
    </ResponsiveContainer>
  );
}
