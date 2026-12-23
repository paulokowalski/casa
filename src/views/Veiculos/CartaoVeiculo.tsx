import { axisProps, gridProps, tooltipProps, yAxisProps } from '../../components/charts/chartTheme';
import { useMemo } from 'react';
import { Alert, Box, Button, Typography, Stack } from '@mui/material';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlineOutlined';
import SellOutlinedIcon from '@mui/icons-material/SellOutlined';
import TrendingDownOutlinedIcon from '@mui/icons-material/TrendingDownOutlined';
import TrendingUpOutlinedIcon from '@mui/icons-material/TrendingUpOutlined';
import EventOutlinedIcon from '@mui/icons-material/EventOutlined';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip as ChartTooltip, XAxis, YAxis } from 'recharts';
import { SectionCard } from '../../components/ui/SectionCard';
import { KpiCard } from '../../components/ui/KpiCard';
import { FichaDeCampos } from '../../components/ui/FichaDeCampos';
import { MenuDeAcoes } from '../../components/ui/MenuDeAcoes';
import { EmptyState } from '../../components/ui/EmptyState';
import { colors } from '../../styles/colors';
import type { Veiculo } from '../../types/veiculos';
import { variacaoFipe } from '../../lib/veiculos/historicoFipe';
import { formatCurrency, todayISO } from '../../utils/format';
import { anoDoModelo, camposDaFicha, mesDoGrafico, pedeAnoModelo, textoDaVariacao } from './apoio';
import {
  avisoDeAtraso,
  rodapeDaVariacao,
  rodapeDoHistorico,
  rodapeDoValor,
  textoDaFicha,
  tituloDaVariacao,
} from './textosDoVeiculo';
import { Grade } from '../../components/ui/Grade';
import { Cuidados } from './Cuidados';
import { Quilometragem } from './Quilometragem';

const brl = (v: number) => formatCurrency(v, true);
function FichaTecnicaVista({ veiculo }: Readonly<{ veiculo: Veiculo }>) {
  const f = veiculo.ficha;
  const preenchidos = camposDaFicha(f);
  const texto = textoDaFicha(f.observacoes, preenchidos.length);
  return (
    <Box aria-label="Ficha técnica">
      <FichaDeCampos itens={[['Código FIPE', veiculo.codigoFipe], ...preenchidos]} />
      {texto && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5, whiteSpace: 'pre-line' }}>
          {texto}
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
  aoMudar: (mensagem: string) => void;
}

export function CartaoVeiculo({ veiculo, onEditar, onExcluir, aoMudar }: Readonly<{ veiculo: Veiculo } & Acoes>) {
  const variacao = variacaoFipe(veiculo.historico);
  const caiu = variacao !== null && variacao.diferenca < 0;
  const atraso = avisoDeAtraso(veiculo.mesReferencia, todayISO());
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
        {atraso && <Alert severity="warning">{atraso}</Alert>}
        {pedeAnoModelo(veiculo) && (
          <Alert severity="info">
            Este valor é de carro zero km. Troque o ano-modelo para ver o valor do seu carro.
            <Button
              color="inherit"
              sx={{ display: 'flex', minHeight: 44, ml: -1, px: 1 }}
              onClick={() => onEditar(veiculo)}
            >
              Trocar ano-modelo
            </Button>
          </Alert>
        )}
        <Grade colunas={{ xs: 2, md: 3 }} sx={{ gap: 2 }}>
          <KpiCard
            label="Valor FIPE"
            tone="brand"
            icon={<SellOutlinedIcon />}
            value={veiculo.valorAtual !== null ? brl(veiculo.valorAtual) : '—'}
            footer={rodapeDoValor(veiculo.mesReferencia)}
          />
          <KpiCard
            label={tituloDaVariacao(variacao)}
            tone={caiu ? 'warning' : 'success'}
            icon={caiu ? <TrendingDownOutlinedIcon /> : <TrendingUpOutlinedIcon />}
            value={textoDaVariacao(variacao?.percentual ?? null)}
            footer={variacao ? rodapeDaVariacao(variacao) : rodapeDoHistorico(veiculo.historico.length)}
          />
          <KpiCard
            label="Ano-modelo"
            tone="info"
            icon={<EventOutlinedIcon />}
            value={anoDoModelo(veiculo.ano)}
            footer={veiculo.combustivel}
          />
        </Grade>
        <Cuidados veiculo={veiculo} aoMudar={aoMudar} />
        <Quilometragem veiculo={veiculo} aoMudar={aoMudar} />
        <FichaTecnicaVista veiculo={veiculo} />
        <Grafico veiculo={veiculo} />
      </Stack>
    </SectionCard>
  );
}
