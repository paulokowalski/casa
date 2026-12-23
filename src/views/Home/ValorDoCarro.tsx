import { useState } from 'react';
import { Box, MenuItem, Skeleton, TextField } from '@mui/material';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from 'recharts';
import { SectionCard } from '../../components/ui/SectionCard';
import { EmptyState } from '../../components/ui/EmptyState';
import { TrendPill } from '../../components/ui/StatusPill';
import { axisProps, gridProps, tooltipProps, yAxisProps } from '../../components/charts/chartTheme';
import { textoDosMeses } from '../../lib/veiculos/historicoFipe';
import { palette } from '../../styles/tokens';
import { formatCurrency } from '../../utils/format';
import type { FipeDoCarro, FipeHistorico, Status } from './painel/tipos';

function Depreciacao({ mediaMensal, projecao12m }: Readonly<{ mediaMensal: number; projecao12m: number }>) {
  return (
    <Box
      sx={{
        mt: 1.5,
        bgcolor: 'grey.50',
        border: 1,
        borderColor: 'divider',
        borderRadius: 2,
        p: 1.5,
        fontSize: '0.8125rem',
      }}
    >
      {mediaMensal < 0 ? (
        <>
          Depreciação média de <b>{formatCurrency(-mediaMensal, true)}/mês</b> · projeção em 12 meses:{' '}
          <b>{formatCurrency(projecao12m, true)}</b>
        </>
      ) : (
        <>
          O valor se manteve ou subiu no período — média de <b>+{formatCurrency(mediaMensal, true)}/mês</b>.
        </>
      )}
    </Box>
  );
}

interface EscolhaDoCarroProps {
  carros: readonly FipeDoCarro[];
  escolhido: string;
  aoEscolher: (id: string) => void;
}

function EscolhaDoCarro({ carros, escolhido, aoEscolher }: Readonly<EscolhaDoCarroProps>) {
  return (
    <TextField
      select
      fullWidth
      label="Carro"
      value={escolhido}
      onChange={(e) => aoEscolher(e.target.value)}
      sx={{ mb: 1.5 }}
    >
      {carros.map(({ id, nome }) => (
        <MenuItem key={id} value={id}>
          {nome}
        </MenuItem>
      ))}
    </TextField>
  );
}

function Grafico({ pontos, celular }: Readonly<{ pontos: FipeDoCarro['pontos']; celular: boolean }>) {
  return (
    <Box sx={{ height: { xs: 180, md: 200 } }}>
      <ResponsiveContainer width="100%" height="100%" debounce={50}>
        <LineChart data={pontos} margin={{ top: 10, right: 12, left: -4, bottom: 0 }}>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="rotulo" {...axisProps} minTickGap={celular ? 30 : 16} />
          <YAxis
            {...yAxisProps}
            width={48}
            domain={['auto', 'auto']}
            tickFormatter={(v: number) => `${Math.round(v / 1000)}k`}
          />
          <RTooltip
            {...tooltipProps}
            formatter={(v) => [formatCurrency(Number(v)), 'FIPE']}
            labelFormatter={(l) => `Referência ${l}`}
          />
          <Line
            type="monotone"
            dataKey="valor"
            stroke={palette.violet[600]}
            strokeWidth={2.5}
            dot={false}
            activeDot={{ r: 5 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </Box>
  );
}

export function ValorDoCarro({
  fipe,
  status,
  celular,
}: Readonly<{ fipe: FipeHistorico | null; status: Status; celular: boolean }>) {
  const [escolhido, setEscolhido] = useState<string | null>(null);
  const carros = fipe?.carros ?? [];
  const carro = carros.find(({ id }) => id === escolhido) ?? carros.at(0);
  const variacao = carro?.variacao ?? null;
  return (
    <SectionCard
      title="Valor do carro (FIPE)"
      subtitle={carro?.descricao}
      action={
        variacao ? (
          <TrendPill value={variacao.percentual / 100} positiveIsGood suffix={`em ${textoDosMeses(variacao.meses)}`} />
        ) : undefined
      }
    >
      {status === 'loading' ? (
        <Skeleton variant="rounded" height={230} />
      ) : (
        <>
          {carro && carros.length > 1 && (
            <EscolhaDoCarro carros={carros} escolhido={carro.id} aoEscolher={setEscolhido} />
          )}
          {!carro || !variacao ? (
            <EmptyState
              message={
                status === 'erro' ? 'Não foi possível carregar o histórico FIPE.' : 'Histórico FIPE insuficiente.'
              }
            />
          ) : (
            <Grafico pontos={carro.pontos} celular={celular} />
          )}
          {variacao && carro?.projecao12m != null && (
            <Depreciacao mediaMensal={variacao.mediaMensal} projecao12m={carro.projecao12m} />
          )}
        </>
      )}
    </SectionCard>
  );
}
