import { axisProps, gridProps, tooltipProps, yAxisProps } from '../../components/charts/chartTheme';
import { useMemo } from 'react';
import { Box, Typography, Stack } from '@mui/material';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlineOutlined';
import SellOutlinedIcon from '@mui/icons-material/SellOutlined';
import TrendingDownOutlinedIcon from '@mui/icons-material/TrendingDownOutlined';
import EventOutlinedIcon from '@mui/icons-material/EventOutlined';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip as ChartTooltip, XAxis, YAxis } from 'recharts';
import { SectionCard } from '../../components/ui/SectionCard';
import { KpiCard } from '../../components/ui/KpiCard';
import { FichaDeCampos } from '../../components/ui/FichaDeCampos';
import { MenuDeAcoes } from '../../components/ui/MenuDeAcoes';
import { EmptyState } from '../../components/ui/EmptyState';
import { colors } from '../../styles/colors';
import type { Veiculo } from '../../types/veiculos';
import { formatCurrency } from '../../utils/format';
import { CaracteristicasFipe } from './CaracteristicasFipe';
import { anoDoModelo, camposDaFicha, mesDoGrafico, textoDaVariacao, variacao12Meses } from './apoio';
import { fipeDoVeiculo, rodapeDoHistorico, rodapeDoValor } from './textosDoVeiculo';
import { Grade } from '../../components/ui/Grade';

const brl = (v: number) => formatCurrency(v, true);
function FichaTecnicaVista({ veiculo }: Readonly<{ veiculo: Veiculo }>) {
  const f = veiculo.ficha;
  const preenchidos = camposDaFicha(f);
  if (preenchidos.length === 0 && !f.observacoes) {
    return (
      <Typography variant="body2" color="text.secondary">
        Ficha técnica não preenchida.
      </Typography>
    );
  }
  return (
    <Box aria-label="Ficha técnica">
      <FichaDeCampos itens={preenchidos} />
      {f.observacoes && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5, whiteSpace: 'pre-line' }}>
          {f.observacoes}
        </Typography>
      )}
    </Box>
  );
}

function Grafico({ veiculo }: Readonly<{ veiculo: Veiculo }>) {
  const dados = useMemo(
    () =>
      veiculo.historico.map((p) => ({
        mes: mesDoGrafico(p.mesReferencia),
        valor: p.valor,
      })),
    [veiculo.historico],
  );
  if (dados.length < 2) {
    return (
      <EmptyState message="O histórico cresce um ponto por mês: a API consulta a FIPE todo dia às 7h10." compact />
    );
  }
  return (
    <Box sx={{ height: { xs: 200, md: 240 } }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={dados} margin={{ top: 12, right: 12, left: 4, bottom: 0 }}>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="mes" {...axisProps} minTickGap={24} />
          <YAxis {...yAxisProps} width={80} domain={['auto', 'auto']} tickFormatter={(v: number) => brl(v)} />
          <ChartTooltip {...tooltipProps} formatter={(v) => [brl(Number(v)), 'FIPE']} />
          <Line type="monotone" dataKey="valor" stroke={colors.chart.series[0]} strokeWidth={2} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </Box>
  );
}

interface Acoes {
  onEditar: (v: Veiculo) => void;
  onExcluir: (v: Veiculo) => void;
}

export function CartaoVeiculo({ veiculo, onEditar, onExcluir }: Readonly<{ veiculo: Veiculo } & Acoes>) {
  const variacao = variacao12Meses(veiculo);
  return (
    <SectionCard
      title={veiculo.apelido}
      subtitle={`${veiculo.marca} · ${veiculo.modelo}`}
      action={
        <MenuDeAcoes
          rotulo={`Ações de ${veiculo.apelido}`}
          acoes={[
            { rotulo: 'Editar', icone: <EditOutlinedIcon fontSize="small" />, onClick: () => onEditar(veiculo) },
            {
              rotulo: 'Excluir',
              icone: <DeleteOutlineIcon fontSize="small" />,
              onClick: () => onExcluir(veiculo),
              perigo: true,
            },
          ]}
        />
      }
    >
      <Stack spacing={2.5}>
        <Grade colunas={{ xs: 2, md: 3 }} sx={{ gap: 2 }}>
          <KpiCard
            label="Valor FIPE"
            tone="brand"
            icon={<SellOutlinedIcon />}
            value={veiculo.valorAtual !== null ? brl(veiculo.valorAtual) : '—'}
            footer={rodapeDoValor(veiculo.mesReferencia)}
          />
          <KpiCard
            label="Variação 12 meses"
            tone={variacao !== null && variacao < 0 ? 'warning' : 'success'}
            icon={<TrendingDownOutlinedIcon />}
            value={textoDaVariacao(variacao)}
            footer={rodapeDoHistorico(veiculo.historico.length)}
          />
          <KpiCard
            label="Ano-modelo"
            tone="info"
            icon={<EventOutlinedIcon />}
            value={anoDoModelo(veiculo.ano)}
            footer={veiculo.combustivel}
          />
        </Grade>
        <CaracteristicasFipe fipe={fipeDoVeiculo(veiculo)} />
        <FichaTecnicaVista veiculo={veiculo} />
        <Grafico veiculo={veiculo} />
      </Stack>
    </SectionCard>
  );
}
