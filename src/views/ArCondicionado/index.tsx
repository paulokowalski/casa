import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  Alert,
  Box,
  Button,
  IconButton,
  Link,
  MenuItem,
  Skeleton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { PageHeader } from '../../components/ui/PageHeader';
import { SectionCard } from '../../components/ui/SectionCard';
import { StatusPill } from '../../components/ui/StatusPill';
import { EmptyState } from '../../components/ui/EmptyState';
import { CorpoDaTela } from '../../components/ui/Coluna';
import { AbasDaTela } from '../../components/ui/AbasDaTela';
import { axisProps, gridProps, tooltipProps, yAxisProps } from '../../components/charts/chartTheme';
import { colors } from '../../styles/colors';
import { tones } from '../../styles/tokens';
import { arCondicionadoService } from '../../services/arCondicionado';
import type { ArAgora, ArAparelho, ArComando, ArDiaDoAparelho, ArHoras, ArResumoDia } from '../../types/arCondicionado';
import { fichaDoAr, resumoDaFicha } from './fichas';
import { Secao } from '../Servidor/Secao';
import { useRepetir } from '../Servidor/useRepetir';
import { diasAtras, graus, isoLocal, minutosLegivel } from '../Servidor/formatos';
import { useTarifa } from '../Home/painel/useTarifa';
import { Tarifa } from '../Home/Cambio';
import { formatCurrency, formatDateBR } from '../../utils/format';
import {
  ATUALIZAR_AGORA_MS,
  ATUALIZAR_HISTORICO_MS,
  consumoAcumulado,
  consumoPorHora,
  custoEmReais,
  diaVizinho,
  DIAS_NO_GRAFICO,
  esforcoDoCompressor,
  estatisticasDePotencia,
  faixasNoMaximo,
  horasPorDia,
  kwhPorDia,
  modoLegivel,
  MODOS_DO_COMANDO,
  modoDaSelecao,
  proximaTemperatura,
  type TemperaturaPendente,
  opacidadeDaHora,
  reguaDoEsforco,
  resumoDoPeriodo,
  tomDoAlerta,
  watts,
} from './apoio';

const grauOuTraco = (v: number | null) => (v === null ? '—' : graus(v));
const corDaSerie = (i: number) => colors.chart.series[i % colors.chart.series.length];

function useLeitura<T>(ler: () => Promise<T>, intervaloMs: number) {
  const [lido, setLido] = useState<{ de: () => Promise<T>; valor: T } | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const pedido = useRef(0);
  const atualizar = useCallback(() => {
    const este = ++pedido.current;
    ler()
      .then((valor) => {
        if (este !== pedido.current) return;
        setLido({ de: ler, valor });
        setErro(null);
      })
      .catch((e: Error) => este === pedido.current && setErro(e.message));
  }, [ler]);
  useRepetir(atualizar, intervaloMs);
  // a leitura de outro dia não aparece enquanto a do dia escolhido não chega
  return { valor: lido?.de === ler ? lido.valor : null, erro, atualizar };
}

const kwhLegivel = (v: number | null) => (v === null ? '—' : `${v.toLocaleString('pt-BR')} kWh`);
const reaisOuTraco = (v: number | null) => (v === null ? '—' : formatCurrency(v));
const MARGEM = { top: 8, right: 8, left: -4, bottom: 0 };

function Numero({ rotulo, valor, detalhe }: Readonly<{ rotulo: string; valor: string; detalhe?: string }>) {
  return (
    <SectionCard>
      <Box role="group" aria-label={`${rotulo}: ${valor}`}>
        <Typography variant="caption">{rotulo}</Typography>
        <Typography variant="h4">{valor}</Typography>
        {detalhe && (
          <Typography variant="body2" color="text.secondary">
            {detalhe}
          </Typography>
        )}
      </Box>
    </SectionCard>
  );
}

function Numeros({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', md: 'repeat(4, minmax(0, 1fr))' },
        gap: 2,
      }}
    >
      {children}
    </Box>
  );
}

function Grafico({
  titulo,
  subtitulo,
  children,
}: Readonly<{ titulo: string; subtitulo?: string; children: ReactNode }>) {
  return (
    <SectionCard title={titulo} subtitle={subtitulo}>
      <Box sx={{ height: { xs: 220, md: 260 } }}>
        <ResponsiveContainer width="100%" height="100%">
          {children}
        </ResponsiveContainer>
      </Box>
    </SectionCard>
  );
}

function Comandos({ a, aoEnviar }: Readonly<{ a: ArAparelho; aoEnviar: () => void }>) {
  const [enviando, setEnviando] = useState(false);
  const [retorno, setRetorno] = useState<{ ok: boolean; texto: string } | null>(null);
  const [pendente, setPendente] = useState<TemperaturaPendente | null>(null);
  const enviar = (c: Omit<ArComando, 'aparelho'>) => {
    setEnviando(true);
    arCondicionadoService
      .comando({ aparelho: a.aparelho, ...c })
      .then(() => {
        if (c.temperatura !== undefined) setPendente({ de: a.ajustado, valor: c.temperatura });
        setRetorno({ ok: true, texto: 'Comando enviado. A leitura atualiza em até 1 minuto.' });
        aoEnviar();
      })
      .catch((e: Error) => setRetorno({ ok: false, texto: e.message }))
      .finally(() => setEnviando(false));
  };
  const temperatura = (passo: number) =>
    enviar({ acao: 'TEMPERATURA', temperatura: proximaTemperatura(a.ajustado, pendente, passo) });
  return (
    <Stack spacing={1} role="group" aria-label={`Comandos de ${a.nome}`}>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 1 }}>
        <Button
          variant={a.ligado ? 'outlined' : 'contained'}
          size="small"
          disabled={enviando}
          onClick={() => enviar({ acao: a.ligado ? 'DESLIGAR' : 'LIGAR' })}
        >
          {a.ligado ? 'Desligar' : 'Ligar'}
        </Button>
        <IconButton aria-label={`Baixar temperatura de ${a.nome}`} disabled={enviando} onClick={() => temperatura(-1)}>
          <RemoveIcon />
        </IconButton>
        <IconButton aria-label={`Subir temperatura de ${a.nome}`} disabled={enviando} onClick={() => temperatura(1)}>
          <AddIcon />
        </IconButton>
        <TextField
          select
          size="small"
          label="Modo"
          value={modoDaSelecao(a.modo)}
          disabled={enviando}
          onChange={(e) => enviar({ acao: 'MODO', modo: e.target.value })}
          sx={{ minWidth: 170 }}
        >
          {MODOS_DO_COMANDO.map((m) => (
            <MenuItem key={m} value={m}>
              {modoLegivel(m)}
            </MenuItem>
          ))}
        </TextField>
      </Stack>
      {retorno && (
        <Alert severity={retorno.ok ? 'success' : 'warning'} onClose={() => setRetorno(null)}>
          {retorno.texto}
        </Alert>
      )}
    </Stack>
  );
}

function CartaoDoAr({ a, tarifa, aoEnviar }: Readonly<{ a: ArAparelho; tarifa: number; aoEnviar: () => void }>) {
  const esforco = esforcoDoCompressor(a.esforco);
  const ficha = fichaDoAr(a.aparelho);
  return (
    <SectionCard
      title={a.nome}
      action={<StatusPill tone={a.ligado ? 'brand' : 'neutral'}>{modoLegivel(a.modo)}</StatusPill>}
    >
      <Stack spacing={1.5} aria-label={`Situação de ${a.nome}`}>
        <Stack direction="row" spacing={3}>
          <Box>
            <Typography variant="caption">Ambiente</Typography>
            <Typography variant="h4">{grauOuTraco(a.ambiente)}</Typography>
          </Box>
          <Box>
            <Typography variant="caption">Ajustado</Typography>
            <Typography variant="h4" color="text.secondary">
              {grauOuTraco(a.ajustado)}
            </Typography>
          </Box>
          {a.potencia !== null && (
            <Box>
              <Typography variant="caption">Potência agora</Typography>
              <Typography variant="h4">{watts(a.potencia)}</Typography>
            </Box>
          )}
        </Stack>
        {a.kwhHoje !== null && (
          <Typography variant="body2">
            Hoje: {a.kwhHoje.toLocaleString('pt-BR')} kWh · {formatCurrency(custoEmReais(a.kwhHoje, tarifa) ?? 0)}
          </Typography>
        )}
        <Box>
          <Typography variant="caption">Esforço do compressor</Typography>
          <Box
            role="meter"
            aria-label={`Esforço do compressor de ${a.nome}`}
            aria-valuenow={esforco.percentual}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuetext={esforco.rotulo}
            sx={{ height: 8, borderRadius: 1, bgcolor: 'action.hover', overflow: 'hidden', mt: 0.5 }}
          >
            <Box sx={{ height: '100%', width: `${esforco.percentual}%`, bgcolor: tones[esforco.tom].solid }} />
          </Box>
          <Typography variant="body2" sx={{ mt: 0.5 }}>
            {esforco.rotulo}
            {a.minutosNoMaximo > 0 && ` há ${minutosLegivel(a.minutosNoMaximo)}`}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {reguaDoEsforco(a.potenciaNominal, a.referencia)}
          </Typography>
        </Box>
        <Typography variant="body2" color="text.secondary">
          Ligado hoje: {minutosLegivel(a.minutosLigadoHoje)}
          {a.filtro !== null && ` · filtro ${Math.round(a.filtro)}%`}
          {a.desatualizado && ' · sem leitura recente'}
        </Typography>
        {ficha && (
          <Box>
            <Typography variant="caption">{ficha.modelo}</Typography>
            <Typography variant="body2" color="text.secondary">
              {resumoDaFicha(ficha)}
            </Typography>
            <Link
              href={ficha.manual}
              target="_blank"
              rel="noopener noreferrer"
              variant="body2"
              aria-label={`Manual do usuário de ${a.nome} (LG)`}
            >
              Manual do usuário (LG)
            </Link>
          </Box>
        )}
      </Stack>
      <Box sx={{ mt: 2 }}>
        <Comandos a={a} aoEnviar={aoEnviar} />
      </Box>
    </SectionCard>
  );
}

function Alertas({ agora }: Readonly<{ agora: ArAgora }>) {
  if (agora.alertas.length === 0) return <EmptyState compact message="Nenhum alerta agora." humor="feliz" />;
  return (
    <Stack spacing={1}>
      {agora.alertas.map((al) => (
        <SectionCard key={al.aparelho + al.tipo}>
          <Stack spacing={0.5}>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <StatusPill tone={tomDoAlerta(al.nivel)} size="sm">
                {al.nivel === 'CRITICO' ? 'Crítico' : al.nivel === 'ATENCAO' ? 'Atenção' : 'Aviso'}
              </StatusPill>
              <Typography variant="subtitle2">{al.titulo}</Typography>
            </Stack>
            <Typography variant="body2" color="text.secondary">
              {al.detalhe}
            </Typography>
          </Stack>
        </SectionCard>
      ))}
    </Stack>
  );
}

function GraficosDoDia({ d, cor, tarifa }: Readonly<{ d: ArDiaDoAparelho; cor: string; tarifa: number }>) {
  const r = d.resumo;
  const potencia = estatisticasDePotencia(d.pontos);
  const acumulado = consumoAcumulado(d.pontos);
  const porHora = consumoPorHora(d.pontos);
  const faixas = faixasNoMaximo(d.noMaximo);
  const temPotencia = acumulado.length > 0;
  return (
    <Stack spacing={2}>
      <Numeros>
        <Numero rotulo="Consumo" valor={kwhLegivel(r.kwh)} detalhe={reaisOuTraco(custoEmReais(r.kwh, tarifa))} />
        <Numero rotulo="Pico de potência" valor={watts(potencia.pico)} />
        <Numero rotulo="Potência média ligado" valor={watts(potencia.mediaLigado)} />
        <Numero
          rotulo="Ligado"
          valor={minutosLegivel(r.minutosLigado)}
          detalhe={`no máximo ${minutosLegivel(r.minutosNoMaximo)}`}
        />
      </Numeros>

      {temPotencia && (
        <>
          <Grafico
            titulo="Potência ao longo do dia"
            subtitulo="Watts a cada minuto · faixas vermelhas = compressor no máximo"
          >
            <ComposedChart data={d.pontos} margin={MARGEM}>
              <CartesianGrid {...gridProps} />
              <XAxis dataKey="horario" {...axisProps} minTickGap={32} />
              <YAxis {...yAxisProps} width={64} tickFormatter={(v: number) => `${v.toLocaleString('pt-BR')} W`} />
              {faixas.map((f) => (
                <ReferenceArea key={f.de} x1={f.de} x2={f.ate} fill={colors.chart.error} fillOpacity={0.12} />
              ))}
              <Tooltip
                {...tooltipProps}
                formatter={(v) => [watts(v === null || v === undefined ? null : Number(v)), 'Potência']}
              />
              <Area
                type="stepAfter"
                dataKey="potencia"
                name="Potência"
                stroke={cor}
                strokeWidth={2}
                fill={cor}
                fillOpacity={0.15}
                connectNulls={false}
                isAnimationActive={false}
              />
            </ComposedChart>
          </Grafico>

          <Grafico titulo="Consumo acumulado no dia" subtitulo="kWh somados desde a meia-noite">
            <LineChart data={acumulado} margin={MARGEM}>
              <CartesianGrid {...gridProps} />
              <XAxis dataKey="horario" {...axisProps} minTickGap={32} />
              <YAxis {...yAxisProps} width={44} />
              <Tooltip
                {...tooltipProps}
                formatter={(v) => [
                  `${kwhLegivel(Number(v))} · ${reaisOuTraco(custoEmReais(Number(v), tarifa))}`,
                  'Acumulado',
                ]}
              />
              <Line type="monotone" dataKey="kwh" stroke={cor} strokeWidth={2} dot={false} isAnimationActive={false} />
            </LineChart>
          </Grafico>

          <Grafico titulo="Consumo por hora" subtitulo="kWh em cada hora do dia">
            <BarChart data={porHora} margin={MARGEM}>
              <CartesianGrid {...gridProps} />
              <XAxis dataKey="hora" {...axisProps} interval={2} />
              <YAxis {...yAxisProps} width={44} />
              <Tooltip
                {...tooltipProps}
                formatter={(v) =>
                  v === null || v === undefined
                    ? ['sem medição', 'Consumo']
                    : [`${kwhLegivel(Number(v))} · ${reaisOuTraco(custoEmReais(Number(v), tarifa))}`, 'Consumo']
                }
              />
              <Bar dataKey="kwh" fill={cor} radius={[4, 4, 0, 0]} isAnimationActive={false} />
            </BarChart>
          </Grafico>
        </>
      )}

      <Grafico titulo="Temperatura ajustada × ambiente" subtitulo="Faixas vermelhas = compressor no máximo">
        <ComposedChart data={d.pontos} margin={MARGEM}>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="horario" {...axisProps} minTickGap={32} />
          <YAxis
            {...yAxisProps}
            width={52}
            domain={['auto', 'auto']}
            tickFormatter={(v: number) => `${(Math.round(v * 10) / 10).toLocaleString('pt-BR')}°`}
          />
          {faixas.map((f) => (
            <ReferenceArea key={f.de} x1={f.de} x2={f.ate} fill={colors.chart.error} fillOpacity={0.12} />
          ))}
          <Tooltip
            {...tooltipProps}
            formatter={(v, nome) => [v === null || v === undefined ? '—' : graus(Number(v)), nome]}
          />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Line
            type="monotone"
            dataKey="ambiente"
            name="Ambiente"
            stroke={colors.chart.primary}
            strokeWidth={2}
            dot={false}
            connectNulls
            isAnimationActive={false}
          />
          <Line
            type="stepAfter"
            dataKey="ajustado"
            name="Ajustado"
            stroke={colors.chart.secondary}
            strokeWidth={2}
            strokeDasharray="5 4"
            dot={false}
            isAnimationActive={false}
          />
        </ComposedChart>
      </Grafico>
    </Stack>
  );
}

function ConsumoDoArPorDia({
  dias,
  aparelho,
  cor,
  tarifa,
}: Readonly<{ dias: ArResumoDia[]; aparelho: string; cor: string; tarifa: number }>) {
  const doAr = useMemo(() => dias.filter((d) => d.aparelho === aparelho), [dias, aparelho]);
  const resumo = resumoDoPeriodo(doAr, tarifa);
  const emKwh = resumo.totalKwh !== null;
  const linhas = emKwh ? kwhPorDia(doAr) : horasPorDia(doAr);
  if (linhas.length === 0) return <EmptyState compact message="Sem histórico ainda." />;
  return (
    <Grafico
      titulo={emKwh ? 'Consumo deste ar por dia' : 'Horas ligado deste ar por dia'}
      subtitulo={
        emKwh
          ? `Últimos ${DIAS_NO_GRAFICO} dias · ${kwhLegivel(resumo.totalKwh)} (${reaisOuTraco(resumo.totalReais)}) · média ${kwhLegivel(resumo.mediaPorDia)} por dia`
          : `Últimos ${DIAS_NO_GRAFICO} dias`
      }
    >
      <BarChart data={linhas} margin={MARGEM}>
        <CartesianGrid {...gridProps} />
        <XAxis dataKey="dia" {...axisProps} minTickGap={16} />
        <YAxis
          {...yAxisProps}
          width={40}
          domain={emKwh ? [0, 'auto'] : [0, 24]}
          tickFormatter={(v: number) => (emKwh ? String(v) : `${v}h`)}
        />
        <Tooltip
          {...tooltipProps}
          formatter={(v) =>
            emKwh
              ? [`${kwhLegivel(Number(v))} · ${reaisOuTraco(custoEmReais(Number(v), tarifa))}`, 'Consumo']
              : [`${String(v)} h`, 'Ligado']
          }
        />
        {emKwh && resumo.mediaPorDia !== null && (
          <ReferenceLine
            y={resumo.mediaPorDia}
            stroke={colors.chart.muted}
            strokeDasharray="4 4"
            label={{ value: 'média', fontSize: 11, position: 'insideTopRight' }}
          />
        )}
        <Bar dataKey={aparelho} fill={cor} radius={[4, 4, 0, 0]} isAnimationActive={false} />
      </BarChart>
    </Grafico>
  );
}

function Etiqueta({
  aparelho,
  atual,
  aoGravar,
}: Readonly<{ aparelho: string; atual: number | null; aoGravar: () => void }>) {
  const [texto, setTexto] = useState(atual === null ? '' : String(atual));
  const [erro, setErro] = useState<string | null>(null);
  const salvar = () => {
    const watts = texto.trim() === '' ? null : Number(texto);
    arCondicionadoService
      .definirPotenciaNominal(aparelho, watts)
      .then(() => {
        setErro(null);
        aoGravar();
      })
      .catch((e: Error) => setErro(e.message));
  };
  return (
    <SectionCard
      title="Potência da etiqueta"
      subtitle="Vale como 100% do esforço até o ar ter 10 h ligado com potência medida; depois vale o histórico de 30 dias. Vazio apaga."
    >
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
        <TextField
          size="small"
          label="Potência da etiqueta (W)"
          value={texto}
          onChange={(e) => setTexto(e.target.value.replace(/\D/g, ''))}
          slotProps={{ htmlInput: { inputMode: 'numeric' } }}
        />
        <Button variant="outlined" onClick={salvar}>
          Salvar etiqueta
        </Button>
      </Stack>
      {erro && (
        <Alert severity="warning" sx={{ mt: 1 }}>
          {erro}
        </Alert>
      )}
    </SectionCard>
  );
}

function AbaDoAr({
  aparelho,
  cor,
  dias,
  tarifa,
  etiqueta,
  aoGravarEtiqueta,
}: Readonly<{
  aparelho: string;
  cor: string;
  dias: ArResumoDia[] | null;
  tarifa: number;
  etiqueta: number | null;
  aoGravarEtiqueta: () => void;
}>) {
  const hoje = isoLocal(new Date());
  const [data, setData] = useState(hoje);
  const lerDia = useCallback(() => arCondicionadoService.dia(data), [data]);
  const dia = useLeitura(lerDia, ATUALIZAR_AGORA_MS);
  const d = dia.valor?.aparelhos.find((x) => x.resumo.aparelho === aparelho);
  return (
    <Stack spacing={2}>
      <Secao
        id={`ar-dia-${aparelho}`}
        titulo={data === hoje ? 'Hoje' : formatDateBR(data)}
        erro={dia.erro}
        acao={
          <Stack direction="row" spacing={0.5}>
            <IconButton aria-label="Dia anterior" onClick={() => setData(diaVizinho(data, -1))}>
              <ChevronLeftIcon />
            </IconButton>
            <IconButton aria-label="Próximo dia" disabled={data >= hoje} onClick={() => setData(diaVizinho(data, 1))}>
              <ChevronRightIcon />
            </IconButton>
          </Stack>
        }
      >
        {!dia.valor && !dia.erro && <Skeleton variant="rounded" height={260} />}
        {dia.valor && (!d || d.pontos.length === 0) && (
          <EmptyState compact message="Sem leituras deste ar neste dia." />
        )}
        {d && d.pontos.length > 0 && <GraficosDoDia d={d} cor={cor} tarifa={tarifa} />}
      </Secao>
      <Secao id={`ar-historico-${aparelho}`} titulo="Últimos dias">
        {dias ? (
          <ConsumoDoArPorDia dias={dias} aparelho={aparelho} cor={cor} tarifa={tarifa} />
        ) : (
          <Skeleton variant="rounded" height={240} />
        )}
      </Secao>
      <Etiqueta aparelho={aparelho} atual={etiqueta} aoGravar={aoGravarEtiqueta} />
    </Stack>
  );
}

function ConsumoPorAparelho({ dias, tarifa }: Readonly<{ dias: ArResumoDia[]; tarifa: number }>) {
  const r = resumoDoPeriodo(dias, tarifa);
  if (r.totalKwh === null) return null;
  return (
    <Stack spacing={2}>
      <Numeros>
        <Numero rotulo={`Consumo em ${DIAS_NO_GRAFICO} dias`} valor={kwhLegivel(r.totalKwh)} />
        <Numero
          rotulo="Custo no período"
          valor={reaisOuTraco(r.totalReais)}
          detalhe={`tarifa ${formatCurrency(tarifa)}/kWh`}
        />
        <Numero
          rotulo="Média por dia"
          valor={kwhLegivel(r.mediaPorDia)}
          detalhe={reaisOuTraco(custoEmReais(r.mediaPorDia, tarifa))}
        />
        <Numero
          rotulo="Projeção de 30 dias"
          valor={reaisOuTraco(custoEmReais(r.mediaPorDia === null ? null : r.mediaPorDia * 30, tarifa))}
        />
      </Numeros>
      <SectionCard title="Quem mais consome" subtitle={`Últimos ${DIAS_NO_GRAFICO} dias`}>
        <Table size="small" aria-label="Consumo por aparelho">
          <TableHead>
            <TableRow>
              <TableCell>Aparelho</TableCell>
              <TableCell align="right">kWh</TableCell>
              <TableCell align="right">Custo</TableCell>
              <TableCell align="right">Parte</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {r.aparelhos.map((a) => (
              <TableRow key={a.aparelho}>
                <TableCell>{a.nome}</TableCell>
                <TableCell align="right">{a.kwh.toLocaleString('pt-BR')}</TableCell>
                <TableCell align="right">{formatCurrency(a.reais)}</TableCell>
                <TableCell align="right">{a.percentual}%</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </SectionCard>
    </Stack>
  );
}

function GraficoDosDias({ dias, nomes }: Readonly<{ dias: ArResumoDia[]; nomes: [string, string][] }>) {
  const consumo = useMemo(() => kwhPorDia(dias), [dias]);
  const horas = useMemo(() => horasPorDia(dias), [dias]);
  const emKwh = consumo.length > 0;
  const linhas = emKwh ? consumo : horas;
  if (linhas.length === 0) return <EmptyState compact message="Sem histórico ainda." />;
  return (
    <SectionCard
      title={emKwh ? 'Consumo por dia (kWh)' : 'Horas ligado por dia'}
      subtitle={`Últimos ${DIAS_NO_GRAFICO} dias, somando os ares`}
    >
      <Box sx={{ height: { xs: 240, md: 280 } }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={linhas} margin={MARGEM}>
            <CartesianGrid {...gridProps} />
            <XAxis dataKey="dia" {...axisProps} minTickGap={16} />
            <YAxis
              {...yAxisProps}
              width={40}
              domain={emKwh ? [0, 'auto'] : [0, 24]}
              tickFormatter={(v: number) => (emKwh ? String(v) : `${v}h`)}
            />
            <Tooltip {...tooltipProps} formatter={(v, nome) => [`${String(v)} ${emKwh ? 'kWh' : 'h'}`, nome]} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            {nomes.map(([id, nome], i) => (
              <Bar key={id} dataKey={id} name={nome} stackId="h" fill={corDaSerie(i)} isAnimationActive={false} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </Box>
    </SectionCard>
  );
}

function MapaPorHora({ horas }: Readonly<{ horas: ArHoras[] }>) {
  if (horas.length === 0) return null;
  return (
    <SectionCard title="Quando cada ar fica ligado" subtitle="% do tempo ligado em cada hora, últimos 30 dias">
      <Box sx={{ overflowX: 'auto' }}>
        <Box
          role="table"
          aria-label="Percentual ligado por hora"
          sx={{
            display: 'grid',
            gridTemplateColumns: '110px repeat(24, minmax(18px, 1fr))',
            gap: '2px',
            minWidth: 560,
          }}
        >
          <Box role="row" sx={{ display: 'contents' }}>
            <Box role="columnheader" />
            {Array.from({ length: 24 }, (_, h) => (
              <Typography key={h} role="columnheader" variant="caption" sx={{ textAlign: 'center' }}>
                {h % 3 === 0 ? `${h}h` : ''}
              </Typography>
            ))}
          </Box>
          {horas.map((a) => (
            <Box key={a.aparelho} role="row" sx={{ display: 'contents' }}>
              <Typography role="rowheader" variant="body2" noWrap>
                {a.nome}
              </Typography>
              {a.percentualLigado.map((p, h) => (
                <Box
                  key={h}
                  role="cell"
                  title={`${a.nome} · ${h}h: ${p === null ? 'sem leitura' : `${p}% ligado`}`}
                  aria-label={`${h}h: ${p === null ? 'sem leitura' : `${p}%`}`}
                  sx={{ height: 24, borderRadius: 0.5, bgcolor: 'action.hover', position: 'relative' }}
                >
                  <Box
                    sx={{
                      position: 'absolute',
                      inset: 0,
                      borderRadius: 0.5,
                      bgcolor: colors.chart.primary,
                      opacity: opacidadeDaHora(p),
                    }}
                  />
                </Box>
              ))}
            </Box>
          ))}
        </Box>
      </Box>
    </SectionCard>
  );
}

export function ArCondicionadoView() {
  const lerAgora = useCallback(() => arCondicionadoService.agora(), []);
  const lerDias = useCallback(
    () => arCondicionadoService.dias(diasAtras(DIAS_NO_GRAFICO - 1), isoLocal(new Date())),
    [],
  );
  const lerHoras = useCallback(
    () => arCondicionadoService.horas(diasAtras(DIAS_NO_GRAFICO - 1), isoLocal(new Date())),
    [],
  );
  const agora = useLeitura(lerAgora, ATUALIZAR_AGORA_MS);
  const dias = useLeitura(lerDias, ATUALIZAR_HISTORICO_MS);
  const horas = useLeitura(lerHoras, ATUALIZAR_HISTORICO_MS);
  const [aba, setAba] = useState('todos');
  const { tarifa, setTarifa } = useTarifa(true);

  const aparelhos = useMemo(() => agora.valor?.aparelhos ?? [], [agora.valor]);
  const nomes = useMemo<[string, string][]>(() => aparelhos.map((a) => [a.aparelho, a.nome]), [aparelhos]);
  const abas = useMemo(
    () => [{ id: 'todos', rotulo: 'Todos' }, ...nomes.map(([id, nome]) => ({ id, rotulo: nome }))],
    [nomes],
  );
  const indice = nomes.findIndex(([id]) => id === aba);

  return (
    <CorpoDaTela>
      <PageHeader
        title="Ar-condicionado"
        subtitle="Leituras do Home Assistant a cada minuto"
        actions={<Tarifa tarifa={tarifa} setTarifa={setTarifa} />}
      />

      <Secao id="ar-agora" titulo="Agora" erro={agora.erro}>
        {!agora.valor && !agora.erro && <Skeleton variant="rounded" height={180} />}
        {agora.valor && aparelhos.length === 0 && <EmptyState compact message="Nenhum ar enviou leitura ainda." />}
        {aparelhos.length > 0 && (
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: 'repeat(3, minmax(0, 1fr))' },
              gap: 2,
            }}
          >
            {aparelhos.map((a) => (
              <CartaoDoAr key={a.aparelho} a={a} tarifa={tarifa} aoEnviar={agora.atualizar} />
            ))}
          </Box>
        )}
      </Secao>

      {agora.valor && (
        <Secao id="ar-alertas" titulo="Alertas">
          <Alertas agora={agora.valor} />
        </Secao>
      )}

      <AbasDaTela abas={abas} valor={indice < 0 ? 'todos' : aba} onMudar={setAba} rotulo="Aparelhos" />

      {indice < 0 ? (
        <Secao id="ar-historico" titulo="Todos os ares" erro={dias.erro ?? horas.erro}>
          {dias.valor && <ConsumoPorAparelho dias={dias.valor} tarifa={tarifa} />}
          {dias.valor && <GraficoDosDias dias={dias.valor} nomes={nomes} />}
          {horas.valor && <MapaPorHora horas={horas.valor} />}
        </Secao>
      ) : (
        <AbaDoAr
          key={aba}
          aparelho={aba}
          cor={corDaSerie(indice)}
          dias={dias.valor}
          tarifa={tarifa}
          etiqueta={aparelhos[indice]?.potenciaNominal ?? null}
          aoGravarEtiqueta={agora.atualizar}
        />
      )}
    </CorpoDaTela>
  );
}
