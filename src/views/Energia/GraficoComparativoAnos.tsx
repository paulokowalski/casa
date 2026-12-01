import { useEffect, useMemo, useState } from 'react';
import { Box, Skeleton, Typography } from '@mui/material';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from 'recharts';
import { SectionCard } from '../../components/ui/SectionCard';
import { EmptyState } from '../../components/ui/EmptyState';
import { axisProps, gridProps, yAxisProps } from '../../components/charts/chartTheme';
import { api } from '../../services/api';
import { API_URLS } from '../../config/urls';
import { ANO_INICIAL_ENERGIA, geracaoPorMes, type GeracaoMesApi } from '../../contexts/EnergiaContext';
import { chartPalette, palette, shadow, surface } from '../../styles/tokens';
import { MONTHS_PT, MONTHS_SHORT_PT, capitalize, formatNumber } from '../../utils/format';

const CORES_DOS_ANOS = [chartPalette[1], chartPalette[2], chartPalette[3], chartPalette[4], chartPalette[6]];
const MAXIMO_DE_ANOS = CORES_DOS_ANOS.length;

const corDoAno = (ano: number) => CORES_DOS_ANOS[(ano - ANO_INICIAL_ENERGIA) % CORES_DOS_ANOS.length];
const chave = (ano: number) => `a${ano}`;

interface Ano {
  ano: number;
  porMes: number[];
  total: number;
}

type Ponto = { idx: number; mes: string } & Record<string, number | string | null>;

function anosDoComparativo(): number[] {
  const atual = new Date().getFullYear();
  const primeiro = Math.max(ANO_INICIAL_ENERGIA, atual - MAXIMO_DE_ANOS + 1);
  return Array.from({ length: atual - primeiro + 1 }, (_, i) => primeiro + i);
}

export function GraficoComparativoAnos() {
  const [anos, setAnos] = useState<Ano[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let ativo = true;
    Promise.all(
      anosDoComparativo().map((ano) =>
        api
          .get<GeracaoMesApi[]>(API_URLS.GERACAO_SOLAR_ANO(ano))
          .then((res) => geracaoPorMes(res.data))
          .catch((error) => {
            console.error(`Erro ao carregar a geração de ${ano}:`, error);
            return null;
          })
          .then((porMes) => ({ ano, porMes })),
      ),
    )
      .then((resultados) => {
        if (!ativo) return;
        setAnos(
          resultados
            .filter((r): r is { ano: number; porMes: number[] } => r.porMes !== null && r.porMes.some((v) => v > 0))
            .map((r) => ({ ...r, total: r.porMes.reduce((a, v) => a + v, 0) })),
        );
      })
      .finally(() => ativo && setLoading(false));
    return () => {
      ativo = false;
    };
  }, []);

  const pontos = useMemo<Ponto[]>(
    () =>
      MONTHS_SHORT_PT.map((mes, idx) => {
        const ponto: Ponto = { idx, mes };
        anos.forEach((a) => {
          ponto[chave(a.ano)] = a.porMes[idx] > 0 ? a.porMes[idx] : null;
        });
        return ponto;
      }),
    [anos],
  );

  return (
    <SectionCard title="Comparativo entre anos" subtitle="kWh gerados em cada mês, um ano por linha">
      {loading ? (
        <Skeleton variant="rounded" height={300} />
      ) : anos.length === 0 ? (
        <EmptyState message="Sem geração registrada." />
      ) : (
        <>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: { xs: 1.5, md: 2.5 }, mb: 1.5 }}>
            {anos.map((a) => (
              <Legenda key={a.ano} ano={a.ano} total={a.total} />
            ))}
          </Box>
          <Box sx={{ height: 300 }} role="img" aria-label={descricao(anos)}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={pontos} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
                <CartesianGrid {...gridProps} />
                <XAxis dataKey="mes" {...axisProps} interval={0} fontSize={11} />
                <YAxis {...yAxisProps} width={44} />
                <Tooltip
                  content={(props) => <Dica {...props} anos={anos} />}
                  cursor={{ stroke: palette.gray[300], strokeWidth: 1 }}
                />
                {anos.map((a) => (
                  <Line
                    key={a.ano}
                    type="monotone"
                    dataKey={chave(a.ano)}
                    name={String(a.ano)}
                    stroke={corDoAno(a.ano)}
                    strokeWidth={2}
                    dot={{ r: 4, fill: corDoAno(a.ano), stroke: surface.paper, strokeWidth: 2 }}
                    activeDot={{ r: 6, fill: corDoAno(a.ano), stroke: surface.paper, strokeWidth: 2 }}
                    isAnimationActive={false}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </Box>
        </>
      )}
    </SectionCard>
  );
}

function Legenda({ ano, total }: Readonly<{ ano: number; total: number }>) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, fontSize: '0.75rem', color: 'text.secondary' }}>
      <Box sx={{ width: 14, height: 0, borderTop: `2px solid ${corDoAno(ano)}`, position: 'relative' }}>
        <Box
          sx={{
            position: 'absolute',
            left: 3,
            top: -5,
            width: 8,
            height: 8,
            borderRadius: '50%',
            bgcolor: corDoAno(ano),
          }}
        />
      </Box>
      <Box component="span" sx={{ color: 'text.primary', fontWeight: 600 }}>
        {ano}
      </Box>
      <span>{formatNumber(total, 0)} kWh</span>
    </Box>
  );
}

function Dica({ active, payload, anos }: TooltipContentProps & { anos: Ano[] }) {
  if (!active || !payload?.length) return null;
  const idx = (payload[0].payload as Ponto).idx;
  const linhas = anos.filter((a) => a.porMes[idx] > 0);
  if (linhas.length === 0) return null;
  return (
    <Box
      sx={{
        bgcolor: 'background.paper',
        border: `1px solid ${surface.border}`,
        borderRadius: 2.5,
        boxShadow: shadow.lg,
        px: 1.75,
        py: 1.5,
        minWidth: 180,
        fontSize: '0.75rem',
      }}
    >
      <Typography sx={{ fontWeight: 600, fontSize: '0.8125rem', mb: 1 }}>{capitalize(MONTHS_PT[idx])}</Typography>
      {linhas.map((a) => {
        const anterior = anos.find((b) => b.ano === a.ano - 1)?.porMes[idx] ?? 0;
        const variacao = anterior > 0 ? ((a.porMes[idx] - anterior) / anterior) * 100 : null;
        return (
          <Box key={a.ano} sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.5 }}>
            <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: corDoAno(a.ano), flexShrink: 0 }} />
            <Box component="span" sx={{ color: 'text.secondary', flex: 1 }}>
              {a.ano}
            </Box>
            <b>{formatNumber(a.porMes[idx])} kWh</b>
            {variacao !== null && (
              <Box component="span" sx={{ color: 'text.secondary', minWidth: 52, textAlign: 'right' }}>
                {variacao >= 0 ? '+' : ''}
                {formatNumber(variacao, 0)}%
              </Box>
            )}
          </Box>
        );
      })}
    </Box>
  );
}

function descricao(anos: Ano[]): string {
  return `Geração por mês comparada entre ${anos.map((a) => a.ano).join(', ')}. ${anos
    .map((a) => `${a.ano}: ${formatNumber(a.total, 0)} kWh no ano`)
    .join('; ')}.`;
}
