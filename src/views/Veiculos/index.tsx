import { axisProps, gridProps, tooltipProps, yAxisProps } from '../../components/charts/chartTheme';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Box, Button, Typography, Stack } from '@mui/material';
import { Carregando } from '../../components/ui/Carregando';
import { AvisoErro } from '../../components/ui/AvisoErro';
import AddIcon from '@mui/icons-material/Add';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlineOutlined';
import SellOutlinedIcon from '@mui/icons-material/SellOutlined';
import TrendingDownOutlinedIcon from '@mui/icons-material/TrendingDownOutlined';
import EventOutlinedIcon from '@mui/icons-material/EventOutlined';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip as ChartTooltip, XAxis, YAxis } from 'recharts';
import { PageHeader } from '../../components/ui/PageHeader';
import { SectionCard } from '../../components/ui/SectionCard';
import { KpiCard } from '../../components/ui/KpiCard';
import { FichaDeCampos } from '../../components/ui/FichaDeCampos';
import { MenuDeAcoes } from '../../components/ui/MenuDeAcoes';
import { EmptyState } from '../../components/ui/EmptyState';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { FloatingAction } from '../../components/ui/FloatingAction';
import { useToast } from '../../contexts/ToastContext';

import { colors } from '../../styles/colors';
import { veiculosService } from '../../services/veiculos';
import type { Veiculo } from '../../types/veiculos';
import { formatCurrency } from '../../utils/format';
import { CaracteristicasFipe, FormVeiculo } from './FormVeiculo';
import { CorpoDaTela } from '../../components/ui/Coluna';

const brl = (v: number) => formatCurrency(v, true);
const numero = (v: number) => v.toLocaleString('pt-BR');

function variacao12Meses(v: Veiculo): number | null {
  const h = v.historico;
  if (h.length < 2) return null;
  const inicio = h[Math.max(0, h.length - 13)].valor;
  return inicio ? (h[h.length - 1].valor / inicio - 1) * 100 : null;
}

function FichaTecnicaVista({ veiculo }: Readonly<{ veiculo: Veiculo }>) {
  const f = veiculo.ficha;
  const consumo = [
    f.consumoCidade !== null ? `${numero(f.consumoCidade)} cidade` : null,
    f.consumoEstrada !== null ? `${numero(f.consumoEstrada)} estrada` : null,
  ].filter(Boolean);
  const itens: [string, string | null][] = [
    ['Placa', f.placa],
    ['Cor', f.cor],
    ['Quilometragem', f.quilometragem !== null ? `${numero(f.quilometragem)} km` : null],
    ['Motor', f.motor],
    ['Potência', f.potenciaCv !== null ? `${f.potenciaCv} cv` : null],
    ['Câmbio', f.cambio],
    ['Consumo (km/l)', consumo.length ? consumo.join(' · ') : null],
  ];
  const preenchidos = itens.filter(([, v]) => v);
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
        mes: p.mesReferencia.replace(/^(\d{2})\/\d{2}(\d{2})$/, '$1/$2'),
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

function CartaoVeiculo({ veiculo, onEditar, onExcluir }: Readonly<{ veiculo: Veiculo } & Acoes>) {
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
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', md: 'repeat(3, 1fr)' },
            gap: 2,
          }}
        >
          <KpiCard
            label="Valor FIPE"
            tone="brand"
            icon={<SellOutlinedIcon />}
            value={veiculo.valorAtual !== null ? brl(veiculo.valorAtual) : '—'}
            footer={veiculo.mesReferencia ? `referência ${veiculo.mesReferencia}` : 'sem consulta ainda'}
          />
          <KpiCard
            label="Variação 12 meses"
            tone={variacao !== null && variacao < 0 ? 'warning' : 'success'}
            icon={<TrendingDownOutlinedIcon />}
            value={variacao === null ? '—' : `${variacao > 0 ? '+' : ''}${variacao.toFixed(1).replace('.', ',')}%`}
            footer={`${veiculo.historico.length} ${veiculo.historico.length === 1 ? 'mês' : 'meses'} de histórico`}
          />
          <KpiCard
            label="Ano-modelo"
            tone="info"
            icon={<EventOutlinedIcon />}
            value={veiculo.ano >= 32000 ? '0 km' : String(veiculo.ano)}
            footer={veiculo.combustivel}
          />
        </Box>
        <CaracteristicasFipe
          fipe={{
            codigoFipe: veiculo.codigoFipe,
            anoModelo: veiculo.anoModelo,
            marca: veiculo.marca,
            modelo: veiculo.modelo,
            ano: veiculo.ano,
            combustivel: veiculo.combustivel,
            valor: veiculo.valorAtual ?? 0,
            mesReferencia: veiculo.mesReferencia ?? '',
          }}
        />
        <FichaTecnicaVista veiculo={veiculo} />
        <Grafico veiculo={veiculo} />
      </Stack>
    </SectionCard>
  );
}

export function VeiculosView() {
  const [veiculos, setVeiculos] = useState<Veiculo[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const { notify } = useToast();
  const [form, setForm] = useState<{ aberto: boolean; veiculo: Veiculo | null }>({ aberto: false, veiculo: null });
  const [excluir, setExcluir] = useState<Veiculo | null>(null);
  const [excluindo, setExcluindo] = useState(false);
  const [erroExcluir, setErroExcluir] = useState<string | null>(null);

  const ler = useCallback(() => {
    veiculosService
      .listar()
      .then((v) => {
        setVeiculos(v);
        setErro(null);
      })
      .catch((e: Error) => setErro(e.message));
  }, []);

  useEffect(() => {
    ler();
  }, [ler]);

  const novo = () => setForm({ aberto: true, veiculo: null });

  const confirmarExclusao = () => {
    if (!excluir) return;
    setExcluindo(true);
    setErroExcluir(null);
    veiculosService
      .remover(excluir.id)
      .then(() => {
        notify(`"${excluir.apelido}" excluído. O histórico de valores fica guardado.`);
        setExcluir(null);
        ler();
      })
      .catch((e: Error) => setErroExcluir(e.message))
      .finally(() => setExcluindo(false));
  };

  return (
    <CorpoDaTela>
      <PageHeader title="Carros" subtitle="Valor na tabela FIPE e ficha técnica dos carros da casa" />
      {erro && <AvisoErro mensagem={erro} tentar={ler} />}
      {veiculos === null && !erro ? (
        <Carregando linhas={4} />
      ) : veiculos && veiculos.length === 0 ? (
        <SectionCard>
          <EmptyState
            message="Nenhum carro cadastrado."
            action={
              <Button variant="contained" startIcon={<AddIcon />} onClick={novo}>
                Novo carro
              </Button>
            }
          />
        </SectionCard>
      ) : (
        veiculos?.map((v) => (
          <CartaoVeiculo
            key={v.id}
            veiculo={v}
            onEditar={(x) => setForm({ aberto: true, veiculo: x })}
            onExcluir={(x) => {
              setErroExcluir(null);
              setExcluir(x);
            }}
          />
        ))
      )}
      <FormVeiculo
        open={form.aberto}
        veiculo={form.veiculo}
        onClose={() => setForm({ aberto: false, veiculo: null })}
        onSalvo={(v) => {
          notify(form.veiculo ? `"${v.apelido}" salvo.` : `"${v.apelido}" cadastrado. A FIPE é consultada todo dia.`);
          ler();
        }}
      />
      <ConfirmDialog
        open={!!excluir}
        title="Excluir carro"
        description={`Parar de monitorar "${excluir?.apelido ?? ''}"? O histórico de valores da FIPE fica guardado.`}
        confirmLabel="Excluir"
        destructive
        loading={excluindo}
        error={erroExcluir}
        onConfirm={confirmarExclusao}
        onClose={() => setExcluir(null)}
      />
      <FloatingAction label="Novo carro" icon={<AddIcon />} onClick={novo} />
    </CorpoDaTela>
  );
}
