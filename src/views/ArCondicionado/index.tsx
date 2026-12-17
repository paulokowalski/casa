import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Box,
  Button,
  Collapse,
  IconButton,
  Link,
  MenuItem,
  Skeleton,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import ExpandMoreRoundedIcon from '@mui/icons-material/ExpandMoreRounded';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceArea,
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
import { axisProps, gridProps, tooltipProps, yAxisProps } from '../../components/charts/chartTheme';
import { colors } from '../../styles/colors';
import { tones } from '../../styles/tokens';
import { formatCurrency, formatDateBR } from '../../utils/format';
import { arCondicionadoService } from '../../services/arCondicionado';
import type { ArAgora, ArAparelho, ArComando, ArHoras, ArResumoDia } from '../../types/arCondicionado';
import { fichaDoAr, resumoDaFicha } from './fichas';
import {
  ATUALIZAR_ANOS_MS,
  historicoDosAnos,
  linhasDoPeriodo,
  medidaDoAparelho,
  numerosDoConsumo,
  type Periodo,
  resumoDasLinhas,
  textoDoValor,
} from './periodos';
import { Secao } from '../Servidor/Secao';
import { useRepetir } from '../Servidor/useRepetir';
import { diasAtras, graus, isoLocal, minutosLegivel } from '../Servidor/formatos';
import { useTarifa } from '../Home/painel/useTarifa';
import { Tarifa } from '../Home/Cambio';
import {
  ATUALIZAR_AGORA_MS,
  ATUALIZAR_HISTORICO_MS,
  DIAS_NO_GRAFICO,
  diaVizinho,
  esforcoDoCompressor,
  modoLegivel,
  MODOS_DO_COMANDO,
  modoDaSelecao,
  proximaTemperatura,
  type TemperaturaPendente,
  opacidadeDaHora,
  custoEmReais,
  diaDoAr,
  reguaDoEsforco,
  resumoDeHoje,
  rotuloDoEsforco,
  severidadeDoAlerta,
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
  // a leitura de outra escolha não aparece enquanto a da escolha atual não chega
  return { valor: lido?.de === ler ? lido.valor : null, erro, atualizar };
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
    <Stack spacing={1}>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
        <TextField
          size="small"
          label="Potência da etiqueta (W)"
          value={texto}
          onChange={(e) => setTexto(e.target.value.replace(/\D/g, ''))}
          slotProps={{ htmlInput: { inputMode: 'numeric' } }}
          helperText="Vale como 100% do esforço até o ar ter 10 h medidas. Vazio apaga."
        />
        <Button variant="outlined" onClick={salvar} sx={{ alignSelf: 'flex-start', mt: 0.25 }}>
          Salvar etiqueta
        </Button>
      </Stack>
      {erro && <Alert severity="warning">{erro}</Alert>}
    </Stack>
  );
}

function CartaoDoAr({ a, tarifa, aoEnviar }: Readonly<{ a: ArAparelho; tarifa: number; aoEnviar: () => void }>) {
  const esforco = esforcoDoCompressor(a.esforco);
  const ficha = fichaDoAr(a.aparelho);
  const [enviando, setEnviando] = useState(false);
  const [retorno, setRetorno] = useState<{ ok: boolean; texto: string } | null>(null);
  const [pendente, setPendente] = useState<TemperaturaPendente | null>(null);
  const [detalhes, setDetalhes] = useState(false);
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
  const idDetalhes = `detalhes-${a.aparelho}`;
  return (
    <SectionCard
      title={a.nome}
      action={<StatusPill tone={a.ligado ? 'brand' : 'neutral'}>{modoLegivel(a.modo)}</StatusPill>}
    >
      <Stack spacing={2} aria-label={`Situação de ${a.nome}`} role="group">
        <Stack spacing={2} role="group" aria-label={`Comandos de ${a.nome}`}>
          <Stack direction="row" spacing={2} sx={{ alignItems: 'flex-end', justifyContent: 'space-between' }}>
            <Box>
              <Typography variant="caption">Ambiente</Typography>
              <Typography variant="h2" component="p">
                {grauOuTraco(a.ambiente)}
              </Typography>
            </Box>
            <Stack
              direction="row"
              sx={{ alignItems: 'center', border: 1, borderColor: 'divider', borderRadius: 999, p: 0.25 }}
            >
              <IconButton
                aria-label={`Baixar temperatura de ${a.nome}`}
                disabled={enviando}
                onClick={() => temperatura(-1)}
              >
                <RemoveIcon />
              </IconButton>
              <Box sx={{ textAlign: 'center', minWidth: 64 }}>
                <Typography variant="caption" sx={{ display: 'block', lineHeight: 1.2 }}>
                  Ajustado
                </Typography>
                <Typography variant="subtitle1" component="span" sx={{ fontWeight: 600 }}>
                  {grauOuTraco(a.ajustado)}
                </Typography>
              </Box>
              <IconButton
                aria-label={`Subir temperatura de ${a.nome}`}
                disabled={enviando}
                onClick={() => temperatura(1)}
              >
                <AddIcon />
              </IconButton>
            </Stack>
          </Stack>

          <Box>
            <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
              <Typography variant="caption">Esforço do compressor</Typography>
              <Typography variant="caption" sx={{ fontWeight: 600, color: tones[esforco.tom].fg }}>
                {rotuloDoEsforco(esforco.rotulo, a.minutosNoMaximo, a.potencia)}
              </Typography>
            </Stack>
            <Box
              role="meter"
              aria-label={`Esforço do compressor de ${a.nome}`}
              aria-valuenow={esforco.percentual}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuetext={esforco.rotulo}
              sx={{ height: 6, borderRadius: 1, bgcolor: 'action.hover', overflow: 'hidden', mt: 0.5 }}
            >
              <Box sx={{ height: '100%', width: `${esforco.percentual}%`, bgcolor: tones[esforco.tom].solid }} />
            </Box>
          </Box>

          <Typography variant="body2" color="text.secondary">
            Hoje:{' '}
            <Box component="strong" sx={{ color: 'text.primary' }}>
              {resumoDeHoje(a.minutosLigadoHoje, a.kwhHoje, a.desatualizado, tarifa)}
            </Box>
          </Typography>

          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
            <Button
              variant={a.ligado ? 'outlined' : 'contained'}
              disabled={enviando}
              onClick={() => enviar({ acao: a.ligado ? 'DESLIGAR' : 'LIGAR' })}
            >
              {a.ligado ? 'Desligar' : 'Ligar'}
            </Button>
            <Button
              aria-expanded={detalhes}
              aria-controls={idDetalhes}
              onClick={() => setDetalhes(!detalhes)}
              endIcon={
                <ExpandMoreRoundedIcon sx={{ transform: detalhes ? 'rotate(180deg)' : 'none', transition: '0.2s' }} />
              }
            >
              Detalhes
            </Button>
          </Stack>

          {retorno && (
            <Alert severity={retorno.ok ? 'success' : 'warning'} onClose={() => setRetorno(null)}>
              {retorno.texto}
            </Alert>
          )}

          <Collapse in={detalhes} id={idDetalhes}>
            <Stack spacing={1.5}>
              <TextField
                select
                size="small"
                label="Modo"
                value={modoDaSelecao(a.modo)}
                disabled={enviando}
                onChange={(e) => enviar({ acao: 'MODO', modo: e.target.value })}
              >
                {MODOS_DO_COMANDO.map((m) => (
                  <MenuItem key={m} value={m}>
                    {modoLegivel(m)}
                  </MenuItem>
                ))}
              </TextField>
              {a.filtro !== null && (
                <Typography variant="body2" color="text.secondary">
                  Filtro {Math.round(a.filtro)}%
                </Typography>
              )}
              <Typography variant="caption" color="text.secondary">
                Esforço: {reguaDoEsforco(a.potenciaNominal, a.referencia)}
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
              <Etiqueta aparelho={a.aparelho} atual={a.potenciaNominal} aoGravar={aoEnviar} />
            </Stack>
          </Collapse>
        </Stack>
      </Stack>
    </SectionCard>
  );
}

function Alertas({ agora }: Readonly<{ agora: ArAgora }>) {
  if (agora.alertas.length === 0) return null;
  return (
    <Stack component="section" aria-label="Alertas" spacing={1}>
      {agora.alertas.map((al) => (
        <Alert key={al.aparelho + al.tipo} severity={severidadeDoAlerta(al.nivel)}>
          <strong>{al.titulo}</strong> {al.detalhe}
        </Alert>
      ))}
    </Stack>
  );
}

function Escolha<T extends string>({
  rotulo,
  valor,
  opcoes,
  aoMudar,
}: Readonly<{ rotulo: string; valor: T; opcoes: [T, string][]; aoMudar: (v: T) => void }>) {
  return (
    <Box sx={{ maxWidth: '100%', overflowX: 'auto' }}>
      <ToggleButtonGroup
        exclusive
        size="small"
        value={valor}
        onChange={(_e, v: T | null) => v && aoMudar(v)}
        aria-label={rotulo}
      >
        {opcoes.map(([id, texto]) => (
          <ToggleButton key={id} value={id} sx={{ px: 1.5, textTransform: 'none', whiteSpace: 'nowrap' }}>
            {texto}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>
    </Box>
  );
}

const MARGEM = { top: 8, right: 8, left: -4, bottom: 0 };
const kwhLegivel = (v: number | null) => (v === null ? '—' : `${v.toLocaleString('pt-BR')} kWh`);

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

function Grafico({
  titulo,
  subtitulo,
  children,
}: Readonly<{ titulo: string; subtitulo: string; children: ReactNode }>) {
  return (
    <SectionCard title={titulo} subtitle={subtitulo}>
      <Box sx={{ height: { xs: 220, md: 260 } }} role="img" aria-label={titulo}>
        <ResponsiveContainer width="100%" height="100%">
          {children}
        </ResponsiveContainer>
      </Box>
    </SectionCard>
  );
}

const faixasVermelhas = (faixas: { de: string; ate: string }[]) =>
  faixas.map((f) => <ReferenceArea key={f.de} x1={f.de} x2={f.ate} fill={colors.chart.error} fillOpacity={0.12} />);

function DiaDoAr({ aparelho, cor, tarifa }: Readonly<{ aparelho: string; cor: string; tarifa: number }>) {
  const hoje = isoLocal(new Date());
  const [data, setData] = useState(hoje);
  const lerDia = useCallback(() => arCondicionadoService.dia(data), [data]);
  const dia = useLeitura(lerDia, ATUALIZAR_AGORA_MS);
  const d = useMemo(() => dia.valor && diaDoAr(dia.valor, aparelho), [dia.valor, aparelho]);
  const quando = data === hoje ? 'hoje' : `em ${formatDateBR(data)}`;
  const legendaFaixas = d && d.faixas.length > 0 ? ' · faixas vermelhas = compressor no máximo' : '';
  return (
    <Stack spacing={2} role="group" aria-label={`Dia do ar ${quando}`}>
      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="subtitle1" component="h3" sx={{ fontWeight: 600 }}>
          {data === hoje ? 'Hoje' : formatDateBR(data)}
        </Typography>
        <Stack direction="row" spacing={0.5}>
          <IconButton aria-label="Dia anterior" onClick={() => setData(diaVizinho(data, -1))}>
            <ChevronLeftIcon />
          </IconButton>
          <IconButton aria-label="Próximo dia" disabled={data >= hoje} onClick={() => setData(diaVizinho(data, 1))}>
            <ChevronRightIcon />
          </IconButton>
        </Stack>
      </Stack>
      {dia.erro && <Alert severity="warning">{dia.erro}</Alert>}
      {dia.valor === null && !dia.erro && <Skeleton variant="rounded" height={240} />}
      {dia.valor && !d && <EmptyState compact message={`Sem leituras deste ar ${quando}.`} />}
      {d && (
        <>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', md: 'repeat(4, minmax(0, 1fr))' },
              gap: 2,
            }}
          >
            <Numero
              rotulo="Consumo"
              valor={kwhLegivel(d.resumo.kwh)}
              detalhe={d.resumo.kwh === null ? undefined : formatCurrency(custoEmReais(d.resumo.kwh, tarifa) ?? 0)}
            />
            <Numero rotulo="Pico de potência" valor={watts(d.pico)} />
            <Numero rotulo="Potência média ligado" valor={watts(d.mediaLigado)} />
            <Numero
              rotulo="Ligado"
              valor={minutosLegivel(d.resumo.minutosLigado)}
              detalhe={`no máximo ${minutosLegivel(d.resumo.minutosNoMaximo)}`}
            />
          </Box>

          {d.pico !== null && (
            <Grafico titulo="Potência" subtitulo={`Watts a cada minuto${legendaFaixas}`}>
              <AreaChart data={d.pontos} margin={MARGEM}>
                <CartesianGrid {...gridProps} />
                <XAxis dataKey="horario" {...axisProps} minTickGap={32} />
                <YAxis {...yAxisProps} width={64} tickFormatter={(v: number) => watts(v)} />
                {faixasVermelhas(d.faixas)}
                <Tooltip {...tooltipProps} formatter={(v) => [watts(v == null ? null : Number(v)), 'Potência']} />
                <Area
                  type="stepAfter"
                  dataKey="potencia"
                  stroke={cor}
                  strokeWidth={2}
                  fill={cor}
                  fillOpacity={0.15}
                  isAnimationActive={false}
                />
              </AreaChart>
            </Grafico>
          )}

          {d.porHora.length > 0 && (
            <Grafico titulo="Consumo por hora" subtitulo="kWh em cada hora do dia">
              <BarChart data={d.porHora} margin={MARGEM}>
                <CartesianGrid {...gridProps} />
                <XAxis dataKey="hora" {...axisProps} interval={2} />
                <YAxis {...yAxisProps} width={44} />
                <Tooltip
                  {...tooltipProps}
                  formatter={(v) => [v == null ? 'sem medição' : textoDoValor(Number(v), 'kwh', tarifa), 'Consumo']}
                />
                <Bar dataKey="kwh" fill={cor} radius={[4, 4, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </Grafico>
          )}

          <Grafico titulo="Temperatura ajustada × ambiente" subtitulo={`Graus a cada minuto${legendaFaixas}`}>
            <LineChart data={d.pontos} margin={MARGEM}>
              <CartesianGrid {...gridProps} />
              <XAxis dataKey="horario" {...axisProps} minTickGap={32} />
              <YAxis
                {...yAxisProps}
                width={52}
                domain={['auto', 'auto']}
                tickFormatter={(v: number) => `${(Math.round(v * 10) / 10).toLocaleString('pt-BR')}°`}
              />
              {faixasVermelhas(d.faixas)}
              <Tooltip {...tooltipProps} formatter={(v, nome) => [grauOuTraco(v == null ? null : Number(v)), nome]} />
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
            </LineChart>
          </Grafico>
        </>
      )}
    </Stack>
  );
}

const PERIODOS: [Periodo, string][] = [
  ['dia', 'Dia'],
  ['mes', 'Mês'],
  ['ano', 'Ano'],
];
const EIXO: Record<Periodo, string> = { dia: 'dia', mes: 'mes', ano: 'ano' };

function Consumo({
  dias,
  anos,
  erroDias,
  erroAnos,
  nomes,
  tarifa,
}: Readonly<{
  dias: ArResumoDia[] | null;
  anos: ArResumoDia[] | null;
  erroDias: string | null;
  erroAnos: string | null;
  nomes: [string, string][];
  tarifa: number;
}>) {
  const [escolhido, setAparelho] = useState('todos');
  const [periodo, setPeriodo] = useState<Periodo>('mes');
  const fonte = periodo === 'dia' ? dias : anos;
  const aparelho = nomes.some(([id]) => id === escolhido) ? escolhido : 'todos';
  const medida = fonte ? medidaDoAparelho(fonte, aparelho) : 'kwh';
  const visiveis = aparelho === 'todos' ? nomes : nomes.filter(([id]) => id === aparelho);
  const mesAtual = isoLocal(new Date()).slice(0, 7);
  const linhas = useMemo(
    () => (fonte ? linhasDoPeriodo(fonte, periodo, medida, aparelho, mesAtual) : null),
    [fonte, periodo, medida, aparelho, mesAtual],
  );
  const resumo = linhas && resumoDasLinhas(linhas, visiveis);
  const cor = (id: string) => corDaSerie(nomes.findIndex(([n]) => n === id));

  return (
    <Secao
      id="ar-consumo"
      titulo="Consumo"
      erro={periodo === 'dia' ? erroDias : erroAnos}
      acao={
        <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', rowGap: 1, minWidth: 0, maxWidth: '100%' }}>
          <Escolha rotulo="Aparelho" valor={aparelho} opcoes={[['todos', 'Todos'], ...nomes]} aoMudar={setAparelho} />
          <Escolha rotulo="Período" valor={periodo} opcoes={PERIODOS} aoMudar={setPeriodo} />
        </Stack>
      }
    >
      {!resumo && !(periodo === 'dia' ? erroDias : erroAnos) && <Skeleton variant="rounded" height={320} />}
      {resumo && resumo.total === null && <EmptyState compact message="Sem histórico ainda." />}
      {resumo && linhas && resumo.total !== null && (
        <Stack spacing={2}>
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 160px), 1fr))', gap: 2 }}>
            {numerosDoConsumo(resumo, medida, periodo, tarifa).map((n) => (
              <SectionCard key={n.rotulo}>
                <Box role="group" aria-label={`${n.rotulo}: ${n.valor}`}>
                  <Typography variant="caption">{n.rotulo}</Typography>
                  <Typography variant="h4">{n.valor}</Typography>
                </Box>
              </SectionCard>
            ))}
          </Box>
          <SectionCard>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 3 }}>
              <Box sx={{ flex: '999 1 480px', minWidth: 0 }}>
                <Typography variant="caption" color="text.secondary">
                  {medida === 'kwh' ? 'kWh' : 'Horas ligado'}
                  {aparelho === 'todos' && ', somando os ares'}
                </Typography>
                <Box sx={{ height: { xs: 240, md: 280 } }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={linhas} margin={{ top: 8, right: 8, left: -4, bottom: 0 }}>
                      <CartesianGrid {...gridProps} />
                      <XAxis dataKey={EIXO[periodo]} {...axisProps} minTickGap={16} />
                      <YAxis
                        {...yAxisProps}
                        width={48}
                        domain={[0, 'auto']}
                        tickFormatter={(v: number) => (medida === 'kwh' ? String(v) : `${v}h`)}
                      />
                      <Tooltip
                        {...tooltipProps}
                        formatter={(v, nome) => [textoDoValor(Number(v), medida, tarifa), nome]}
                      />
                      {visiveis.length > 1 && <Legend wrapperStyle={{ fontSize: 12 }} />}
                      {visiveis.map(([id, nome]) => (
                        <Bar key={id} dataKey={id} name={nome} stackId="h" fill={cor(id)} isAnimationActive={false} />
                      ))}
                    </BarChart>
                  </ResponsiveContainer>
                </Box>
              </Box>
              {visiveis.length > 1 && (
                <Stack spacing={1.5} sx={{ flex: '1 1 220px' }} aria-label="Consumo por aparelho" role="list">
                  <Typography variant="caption" color="text.secondary">
                    {medida === 'kwh' ? 'Quem mais consome' : 'Quem mais fica ligado'}
                  </Typography>
                  {resumo.partes.map((p) => (
                    <Box key={p.aparelho} role="listitem" aria-label={p.nome}>
                      <Stack direction="row" sx={{ justifyContent: 'space-between', gap: 1 }}>
                        <Typography variant="body2" sx={{ fontWeight: 500 }}>
                          {p.nome}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {textoDoValor(p.valor, medida, tarifa)} · {p.percentual}%
                        </Typography>
                      </Stack>
                      <Box sx={{ height: 8, borderRadius: 1, bgcolor: 'action.hover', overflow: 'hidden', mt: 0.5 }}>
                        <Box sx={{ height: '100%', width: `${p.percentual}%`, bgcolor: cor(p.aparelho) }} />
                      </Box>
                    </Box>
                  ))}
                </Stack>
              )}
            </Box>
          </SectionCard>
        </Stack>
      )}
      {aparelho !== 'todos' && (
        <Box sx={{ mt: 2 }}>
          <DiaDoAr aparelho={aparelho} cor={cor(aparelho)} tarifa={tarifa} />
        </Box>
      )}
    </Secao>
  );
}

function MapaPorHora({ horas }: Readonly<{ horas: ArHoras[] }>) {
  if (horas.length === 0) return <EmptyState compact message="Sem histórico ainda." />;
  return (
    <Box sx={{ overflowX: 'auto' }}>
      <Typography variant="caption" color="text.secondary">
        % do tempo ligado em cada hora, últimos {DIAS_NO_GRAFICO} dias
      </Typography>
      <Box
        role="table"
        aria-label="Percentual ligado por hora"
        sx={{
          display: 'grid',
          gridTemplateColumns: '110px repeat(24, minmax(18px, 1fr))',
          gap: '2px',
          minWidth: 560,
          mt: 1,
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
  );
}

function QuandoFicamLigados({ horas, erro }: Readonly<{ horas: ArHoras[] | null; erro: string | null }>) {
  return (
    <Accordion
      disableGutters
      sx={{ borderRadius: '12px !important', border: 1, borderColor: 'divider', '&::before': { display: 'none' } }}
      elevation={0}
    >
      <AccordionSummary expandIcon={<ExpandMoreRoundedIcon />}>
        <Typography sx={{ fontWeight: 600 }}>Quando cada ar fica ligado</Typography>
      </AccordionSummary>
      <AccordionDetails>
        {erro && <Alert severity="warning">{erro}</Alert>}
        {horas && <MapaPorHora horas={horas} />}
        {!horas && !erro && <Skeleton variant="rounded" height={120} />}
      </AccordionDetails>
    </Accordion>
  );
}

function Cartoes({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', md: 'repeat(3, minmax(0, 1fr))' },
        gap: 2,
        alignItems: 'start',
      }}
    >
      {children}
    </Box>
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
  const lerAnos = useCallback(() => historicoDosAnos(arCondicionadoService.dias, new Date().getFullYear()), []);
  const agora = useLeitura(lerAgora, ATUALIZAR_AGORA_MS);
  const dias = useLeitura(lerDias, ATUALIZAR_HISTORICO_MS);
  const horas = useLeitura(lerHoras, ATUALIZAR_HISTORICO_MS);
  const anos = useLeitura(lerAnos, ATUALIZAR_ANOS_MS);
  const { tarifa, setTarifa } = useTarifa(true);

  const aparelhos = useMemo(() => agora.valor?.aparelhos ?? [], [agora.valor]);
  const nomes = useMemo<[string, string][]>(() => aparelhos.map((a) => [a.aparelho, a.nome]), [aparelhos]);

  return (
    <CorpoDaTela>
      <PageHeader
        title="Ar-condicionado"
        subtitle="Leituras do Home Assistant a cada minuto"
        actions={<Tarifa tarifa={tarifa} setTarifa={setTarifa} />}
      />

      {agora.valor && <Alertas agora={agora.valor} />}

      <Secao id="ar-agora" titulo="Agora" erro={agora.erro}>
        {!agora.valor && !agora.erro && <Skeleton variant="rounded" height={180} />}
        {agora.valor && aparelhos.length === 0 && <EmptyState compact message="Nenhum ar enviou leitura ainda." />}
        {aparelhos.length > 0 && (
          <Cartoes>
            {aparelhos.map((a) => (
              <CartaoDoAr key={a.aparelho} a={a} tarifa={tarifa} aoEnviar={agora.atualizar} />
            ))}
          </Cartoes>
        )}
      </Secao>

      <Consumo
        dias={dias.valor}
        anos={anos.valor}
        erroDias={dias.erro}
        erroAnos={anos.erro}
        nomes={nomes}
        tarifa={tarifa}
      />

      <QuandoFicamLigados horas={horas.valor} erro={horas.erro} />
    </CorpoDaTela>
  );
}
