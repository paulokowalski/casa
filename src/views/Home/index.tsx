import { axisProps, gridProps, tooltipProps, yAxisProps } from '../../components/charts/chartTheme';
import { useMemo, useState, type ReactNode } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import {
  Box,
  Button,
  Checkbox,
  FormControlLabel,
  InputAdornment,
  Link,
  Skeleton,
  TextField,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
  Stack,
} from '@mui/material';
import WbSunnyOutlinedIcon from '@mui/icons-material/WbSunnyOutlined';
import ShowChartIcon from '@mui/icons-material/ShowChart';
import AttachMoneyIcon from '@mui/icons-material/AttachMoney';
import DirectionsCarFilledOutlinedIcon from '@mui/icons-material/DirectionsCarFilledOutlined';
import EmojiEventsOutlinedIcon from '@mui/icons-material/EmojiEventsOutlined';
import SavingsOutlinedIcon from '@mui/icons-material/SavingsOutlined';
import CurrencyExchangeIcon from '@mui/icons-material/CurrencyExchange';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import CreditCardOutlinedIcon from '@mui/icons-material/CreditCardOutlined';
import LightbulbOutlinedIcon from '@mui/icons-material/LightbulbOutlined';
import DnsOutlinedIcon from '@mui/icons-material/DnsOutlined';
import WifiOutlinedIcon from '@mui/icons-material/WifiOutlined';
import FlightOutlinedIcon from '@mui/icons-material/FlightOutlined';
import SellOutlinedIcon from '@mui/icons-material/SellOutlined';
import ChildCareOutlinedIcon from '@mui/icons-material/ChildCareOutlined';
import EventNoteOutlinedIcon from '@mui/icons-material/EventNoteOutlined';
import RefreshIcon from '@mui/icons-material/Refresh';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceDot,
  ResponsiveContainer,
  Tooltip as RTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ValorAnimado } from '../../components/ui/ValorAnimado';
import { useAuth } from '../../contexts/AuthContext';
import { KpiCard } from '../../components/ui/KpiCard';
import { SectionCard } from '../../components/ui/SectionCard';
import { EmptyState } from '../../components/ui/EmptyState';
import { IconBadge } from '../../components/ui/IconBadge';
import { StatusPill, TrendPill } from '../../components/ui/StatusPill';

import { colors } from '../../styles/colors';
import { animacao, corDoAssunto, palette, text, type Tone, cascata, levantaAoPassar } from '../../styles/tokens';
import { MONTHS_PT, MONTHS_SHORT_PT, formatCurrency, formatNumber, parseCurrency } from '../../utils/format';
import { MinhasFinancas } from './MinhasFinancas';
import { Saudacao } from './Saudacao';
import { useFinancasHome } from './useFinancasHome';
import { useAvisos } from './useAvisos';
import { PRIORIDADE, ordenarAvisos } from './avisos';
import { useAoVoltar } from '../../hooks/useAoVoltar';
import { PiholeRapido } from './PiholeRapido';
import { TARIFA_PADRAO, useDashboardData, type Cambio, type InsightDia } from './useDashboardData';
import { CorpoDaTela } from '../../components/ui/Coluna';

const kwh = (v: number, casas = 1) => `${formatNumber(v, casas)} kWh`;
const quatroCasas = (v: number) => v.toLocaleString('pt-BR', { minimumFractionDigits: 4, maximumFractionDigits: 4 });
const kw = (w: number) => (w >= 1000 ? `${formatNumber(w / 1000)} kW` : `${Math.round(w)} W`);

const ICONES: Record<InsightDia['icone'], ReactNode> = {
  sol: <WbSunnyOutlinedIcon />,
  grafico: <ShowChartIcon />,
  dolar: <AttachMoneyIcon />,
  carro: <DirectionsCarFilledOutlinedIcon />,
  trofeu: <EmojiEventsOutlinedIcon />,
  conta: <ReceiptLongOutlinedIcon />,
  cartao: <CreditCardOutlinedIcon />,
  dica: <LightbulbOutlinedIcon />,
  servidor: <DnsOutlinedIcon />,
  internet: <WifiOutlinedIcon />,
  aviao: <FlightOutlinedIcon />,
  etiqueta: <SellOutlinedIcon />,
  crianca: <ChildCareOutlinedIcon />,
  agenda: <EventNoteOutlinedIcon />,
};
const VISIVEIS = 6;
const TOM: Record<InsightDia['tom'], Tone> = { bom: 'success', ruim: 'error', neutro: 'neutral', info: 'warning' };

function ResumoDoDia({
  insights,
  carregando,
  aoResolver,
}: Readonly<{ insights: InsightDia[]; carregando: boolean; aoResolver: () => void }>) {
  const [todos, setTodos] = useState(false);
  const [resolvendo, setResolvendo] = useState<string | null>(null);
  const [erroAcao, setErroAcao] = useState<{ id: string; mensagem: string } | null>(null);
  const resolver = (i: InsightDia) => {
    if (!i.acao) return;
    setResolvendo(i.id);
    setErroAcao(null);
    i.acao
      .executar()
      .then(aoResolver)
      .catch((e: unknown) =>
        setErroAcao({ id: i.id, mensagem: e instanceof Error ? e.message : 'Não foi possível salvar.' }),
      )
      .finally(() => setResolvendo(null));
  };
  const urgentes = insights.filter((i) => i.prioridade === PRIORIDADE.urgente).length;
  const mostrados = todos ? insights : insights.slice(0, VISIVEIS);
  return (
    <SectionCard
      title="Resumo do dia"
      action={
        urgentes > 0 ? (
          <StatusPill tone="error">
            {urgentes} {urgentes === 1 ? 'pede atenção' : 'pedem atenção'}
          </StatusPill>
        ) : insights.length > 0 ? (
          <StatusPill>{insights.length} avisos</StatusPill>
        ) : undefined
      }
      sx={{ height: '100%' }}
    >
      {carregando && insights.length === 0 ? (
        <Stack spacing={1.5}>
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} variant="rounded" height={48} />
          ))}
        </Stack>
      ) : insights.length === 0 ? (
        <EmptyState message="Nada pedindo atenção hoje." compact />
      ) : (
        <>
          <Box
            component="ul"
            sx={{
              listStyle: 'none',
              m: 0,
              p: 0,
              display: 'grid',
              gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'repeat(2, minmax(0, 1fr))' },
              columnGap: 4,
            }}
          >
            {mostrados.map((i, idx) => (
              <Box
                component="li"
                key={i.id}
                sx={{
                  display: 'flex',
                  gap: 1.5,
                  py: 1.5,
                  animation: animacao.entrada,
                  ...cascata(60),
                  borderTop: { xs: idx === 0 ? 0 : 1, lg: idx < 2 ? 0 : 1 },
                  borderColor: 'divider',
                  '&:first-of-type': { pt: 0 },
                  '&:nth-of-type(2)': { pt: { lg: 0 } },
                }}
              >
                <IconBadge tone={TOM[i.tom]}>{ICONES[i.icone]}</IconBadge>
                <Box sx={{ minWidth: 0 }}>
                  {i.link ? (
                    <Link
                      component={RouterLink}
                      to={i.link}
                      underline="hover"
                      color="inherit"
                      sx={{ fontWeight: 600, display: 'block' }}
                    >
                      {i.titulo}
                    </Link>
                  ) : (
                    <Typography sx={{ fontWeight: 600 }}>{i.titulo}</Typography>
                  )}
                  {i.prioridade === PRIORIDADE.urgente && (
                    <Box sx={{ mt: 0.5 }}>
                      <StatusPill size="sm" tone="error">
                        atenção
                      </StatusPill>
                    </Box>
                  )}
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
                    {i.texto}
                  </Typography>
                  {i.acao && (
                    <FormControlLabel
                      sx={{ mt: 0.25, ml: -1 }}
                      control={
                        <Checkbox
                          size="small"
                          checked={resolvendo === i.id}
                          disabled={resolvendo !== null}
                          onChange={() => resolver(i)}
                        />
                      }
                      label={<Typography variant="body2">{i.acao.rotulo}</Typography>}
                    />
                  )}
                  {erroAcao?.id === i.id && (
                    <Typography variant="caption" color="error" component="p">
                      {erroAcao.mensagem}
                    </Typography>
                  )}
                </Box>
              </Box>
            ))}
          </Box>
          {insights.length > VISIVEIS && (
            <Button size="small" onClick={() => setTodos((t) => !t)} sx={{ mt: 1 }}>
              {todos ? 'Mostrar menos' : `Mostrar mais ${insights.length - VISIVEIS}`}
            </Button>
          )}
        </>
      )}
    </SectionCard>
  );
}

function Tarifa({ tarifa, setTarifa }: Readonly<{ tarifa: number; setTarifa: (v: number) => void }>) {
  const [editando, setEditando] = useState(false);
  const [texto, setTexto] = useState('');

  if (!editando) {
    return (
      <Tooltip title="Valor pago por kWh na conta de luz (vale em todos os seus aparelhos)" describeChild>
        <Button
          size="small"
          variant="text"
          onClick={() => {
            setTexto(tarifa.toLocaleString('pt-BR', { minimumFractionDigits: 2 }));
            setEditando(true);
          }}
          endIcon={<EditOutlinedIcon sx={{ fontSize: '14px !important' }} />}
          sx={{ minHeight: 28, px: 0.5, color: 'text.secondary', fontWeight: 500, fontSize: '0.8125rem' }}
        >
          tarifa {formatCurrency(tarifa)}
          {tarifa === TARIFA_PADRAO ? ' (estimada)' : ''}
        </Button>
      </Tooltip>
    );
  }

  const salvar = () => {
    const v = parseCurrency(texto);
    if (v > 0) setTarifa(v);
    setEditando(false);
  };
  return (
    <TextField
      size="small"
      autoFocus
      label="Tarifa por kWh"
      value={texto}
      onChange={(e) => setTexto(e.target.value.replace(/[^\d,]/g, ''))}
      onBlur={salvar}
      onKeyDown={(e) => {
        if (e.key === 'Enter') salvar();
        if (e.key === 'Escape') setEditando(false);
      }}
      slotProps={{
        htmlInput: { inputMode: 'decimal' },
        input: { startAdornment: <InputAdornment position="start">R$</InputAdornment> },
      }}
      sx={{ maxWidth: 170 }}
    />
  );
}

function LinhaCambio({ c }: Readonly<{ c: Cambio }>) {
  const faixa = c.maximo - c.minimo;
  const pos = faixa > 0 ? Math.min(100, Math.max(0, ((c.valor - c.minimo) / faixa) * 100)) : 50;
  return (
    <Box>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 1.25, flexWrap: 'wrap' }}>
        <Typography sx={{ fontWeight: 600, flex: 1, minWidth: 100 }}>
          {c.codigo === 'USD' ? 'Dólar (USD)' : 'Euro (EUR)'}
        </Typography>
        <Typography sx={{ fontSize: '1.125rem', fontWeight: 600 }}>R$ {quatroCasas(c.valor)}</Typography>
        <TrendPill value={c.variacao / 100} positiveIsGood={false} />
      </Stack>
      <Box
        role="img"
        aria-label={`Cotação entre a mínima de R$ ${quatroCasas(c.minimo)} e a máxima de R$ ${quatroCasas(c.maximo)}`}
        sx={{ position: 'relative', height: 6, borderRadius: 99, bgcolor: palette.gray[100] }}
      >
        <Box
          sx={{
            position: 'absolute',
            left: `calc(${pos}% - 2px)`,
            top: -5,
            width: 4,
            height: 16,
            borderRadius: 1,
            bgcolor: palette.brand[600],
          }}
        />
      </Box>
      <Stack direction="row" sx={{ justifyContent: 'space-between', mt: 0.75 }}>
        <Typography variant="caption">mín R$ {quatroCasas(c.minimo)}</Typography>
        <Typography variant="caption">máx R$ {quatroCasas(c.maximo)}</Typography>
      </Stack>
    </Box>
  );
}

/** Destaque do Início: a geração de hoje num cartão âmbar (cor de Casa), com a curva de potência do dia. */
const tintaSolar = text.inverse;
const fundoSolar = 'rgba(23, 23, 28, 0.12)';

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
  '&:hover': { bgcolor: 'rgba(23, 23, 28, 0.2)' },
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

function SolarHoje({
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

export function Home() {
  const { usuario, isAdmin } = useAuth();
  const d = useDashboardData(isAdmin);
  const primeiroNome = usuario?.nome.trim().split(/\s+/)[0];
  const theme = useTheme();
  const celular = useMediaQuery(theme.breakpoints.down('sm'));
  const { hoje } = d;
  const [versao, setVersao] = useState(0);
  const atualizar = () => {
    d.recarregar();
    setVersao((v) => v + 1);
  };
  useAoVoltar(atualizar);
  const financas = useFinancasHome(versao);
  const { avisos, carregando: carregandoAvisos } = useAvisos(financas, versao);
  const resumo = useMemo(() => ordenarAvisos([avisos, d.insights]), [avisos, d.insights]);

  const dataLonga = new Date(hoje.ano, hoje.mes - 1, hoje.dia).toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  const economiaMes = d.solarMes ? d.solarMes.acumulado * d.tarifa : null;
  const economiaAno = d.solarAno ? d.solarAno.atual.reduce((a, b) => a + b, 0) * d.tarifa : null;
  const ytd =
    d.solarAno && d.solarAno.ytdAnterior > 0
      ? (d.solarAno.ytdAtual - d.solarAno.ytdAnterior) / d.solarAno.ytdAnterior
      : null;
  const dadosAno = d.solarAno
    ? MONTHS_SHORT_PT.map((m, i) => ({
        mes: m,
        atual: i < hoje.mes ? d.solarAno!.atual[i] : null,
        anterior: d.solarAno!.anterior[i],
      }))
    : [];

  const grade = (colunas: object) => ({
    display: 'grid',
    gridTemplateColumns: { xs: '1fr', ...colunas },
    gap: { xs: 2, md: 2.5 },
  });

  return (
    <CorpoDaTela>
      <Saudacao
        nome={primeiroNome}
        data={dataLonga}
        avisos={resumo}
        carregando={d.carregandoResumo || carregandoAvisos}
        acoes={
          <Button variant="outlined" startIcon={<RefreshIcon />} onClick={atualizar}>
            Atualizar
          </Button>
        }
      />

      {isAdmin && <SolarHoje d={d} celular={celular} aoTentar={atualizar} />}
      {isAdmin && <PiholeRapido versao={versao} />}
      <ResumoDoDia
        insights={resumo}
        carregando={d.carregandoResumo || carregandoAvisos}
        aoResolver={() => setVersao((v) => v + 1)}
      />

      <MinhasFinancas financas={financas} />

      {isAdmin && (
        <>
          <Box
            component="section"
            aria-label="Indicadores"
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(3, minmax(0, 1fr))' },
              gap: { xs: 1.5, md: 2.5 },
            }}
          >
            <KpiCard
              label="Economia solar no mês"
              icon={<SavingsOutlinedIcon />}
              tone="success"
              loading={d.mesStatus === 'loading'}
              value={economiaMes !== null ? formatCurrency(economiaMes) : '—'}
              footer={
                <>
                  {economiaAno ? <StatusPill>{formatCurrency(economiaAno, true)} no ano</StatusPill> : null}
                  <Tarifa tarifa={d.tarifa} setTarifa={d.setTarifa} />
                </>
              }
            />
            <KpiCard
              label="Dólar comercial"
              icon={<CurrencyExchangeIcon />}
              tone="brand"
              loading={d.cambioStatus === 'loading'}
              value={d.cambios.dolar ? `R$ ${quatroCasas(d.cambios.dolar.valor)}` : '—'}
              footer={
                <>
                  {d.cambios.dolar && <TrendPill value={d.cambios.dolar.variacao / 100} positiveIsGood={false} />}
                  {d.cambios.euro && <span>Euro R$ {quatroCasas(d.cambios.euro.valor)}</span>}
                </>
              }
            />
            <KpiCard
              label="Carro · FIPE"
              icon={<DirectionsCarFilledOutlinedIcon />}
              tone="violet"
              loading={d.fipeStatus === 'loading'}
              value={d.fipe?.atual ? formatCurrency(d.fipe.atual, true) : '—'}
              footer={d.fipe?.descricao || 'Cadastre o carro em Casa › Carros'}
            />
          </Box>

          {/* no celular os números de cima já bastam; os gráficos ficam nas telas de cada assunto */}
          {!celular && (
            <>
              <Box sx={grade({ lg: 'repeat(2, minmax(0, 1fr))' })}>
                <SectionCard
                  title="Geração no ano"
                  subtitle={
                    d.solarAno?.melhorMes
                      ? `kWh por mês · melhor mês: ${MONTHS_PT[d.solarAno.melhorMes.idx]} (${kwh(d.solarAno.melhorMes.valor, 0)})`
                      : 'kWh por mês'
                  }
                  action={
                    <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                      <Stack
                        direction="row"
                        spacing={0.75}
                        sx={{ alignItems: 'center', fontSize: '0.75rem', color: 'text.secondary' }}
                      >
                        <Box sx={{ width: 8, height: 8, borderRadius: '2px', bgcolor: palette.gray[300] }} />
                        {hoje.ano - 1}
                      </Stack>
                      <Stack
                        direction="row"
                        spacing={0.75}
                        sx={{ alignItems: 'center', fontSize: '0.75rem', color: 'text.secondary' }}
                      >
                        <Box sx={{ width: 8, height: 8, borderRadius: '2px', bgcolor: colors.chart.primary }} />
                        {hoje.ano}
                      </Stack>
                      {ytd !== null && <TrendPill value={ytd} positiveIsGood />}
                    </Stack>
                  }
                >
                  {d.anoStatus === 'loading' ? (
                    <Skeleton variant="rounded" height={230} />
                  ) : !d.solarAno ? (
                    <EmptyState message="Não foi possível carregar a geração do ano." />
                  ) : (
                    <>
                      <Box sx={{ height: { xs: 200, md: 220 } }}>
                        <ResponsiveContainer width="100%" height="100%" debounce={50}>
                          <BarChart data={dadosAno} margin={{ top: 8, right: 4, left: -8, bottom: 0 }} barGap={2}>
                            <CartesianGrid {...gridProps} />
                            <XAxis dataKey="mes" {...axisProps} interval={celular ? 1 : 0} fontSize={11} />
                            <YAxis {...yAxisProps} width={40} />
                            <RTooltip
                              {...tooltipProps}
                              formatter={(v, n) => [
                                kwh(Number(v), 0),
                                n === 'atual' ? String(hoje.ano) : String(hoje.ano - 1),
                              ]}
                            />
                            <Bar dataKey="anterior" fill={palette.gray[300]} radius={[3, 3, 0, 0]} />
                            <Bar dataKey="atual" fill={colors.chart.primary} radius={[3, 3, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </Box>
                      {d.solarMes?.previsao ? (
                        <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
                          Previsão de {MONTHS_PT[hoje.mes - 1]}: <b>~{kwh(Math.round(d.solarMes.previsao), 0)}</b>
                        </Typography>
                      ) : null}
                    </>
                  )}
                </SectionCard>

                <SectionCard
                  title="Valor do carro (FIPE)"
                  subtitle={d.fipe?.descricao ? `${d.fipe.descricao} · últimos 12 meses` : 'Últimos 12 meses'}
                  action={
                    d.fipe?.variacao12m != null ? (
                      <TrendPill value={d.fipe.variacao12m} positiveIsGood suffix="em 12m" />
                    ) : undefined
                  }
                >
                  {d.fipeStatus === 'loading' ? (
                    <Skeleton variant="rounded" height={230} />
                  ) : !d.fipe || d.fipe.pontos.length < 2 ? (
                    <EmptyState
                      message={
                        d.fipeStatus === 'erro'
                          ? 'Não foi possível carregar o histórico FIPE.'
                          : 'Histórico FIPE insuficiente.'
                      }
                    />
                  ) : (
                    <>
                      <Box sx={{ height: { xs: 180, md: 200 } }}>
                        <ResponsiveContainer width="100%" height="100%" debounce={50}>
                          <LineChart data={d.fipe.pontos} margin={{ top: 10, right: 12, left: -4, bottom: 0 }}>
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
                      {d.fipe.perdaMensalMedia !== null && d.fipe.projecao12m !== null && (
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
                          {d.fipe.perdaMensalMedia > 0 ? (
                            <>
                              Depreciação média de <b>{formatCurrency(d.fipe.perdaMensalMedia, true)}/mês</b> · projeção
                              em 12 meses: <b>{formatCurrency(d.fipe.projecao12m, true)}</b>
                            </>
                          ) : (
                            <>
                              O valor se manteve ou subiu no período — média de{' '}
                              <b>+{formatCurrency(-d.fipe.perdaMensalMedia, true)}/mês</b>.
                            </>
                          )}
                        </Box>
                      )}
                    </>
                  )}
                </SectionCard>
              </Box>

              <SectionCard title="Câmbio hoje" subtitle="Cotação atual entre a mínima e a máxima do dia">
                {d.cambioStatus === 'loading' ? (
                  <Skeleton variant="rounded" height={90} />
                ) : d.cambioStatus === 'erro' ? (
                  <EmptyState message="Não foi possível carregar as cotações." compact />
                ) : (
                  <Box
                    sx={{
                      display: 'grid',
                      gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' },
                      gap: { xs: 2.5, md: 5 },
                    }}
                  >
                    {d.cambios.dolar && <LinhaCambio c={d.cambios.dolar} />}
                    {d.cambios.euro && <LinhaCambio c={d.cambios.euro} />}
                  </Box>
                )}
              </SectionCard>
            </>
          )}
        </>
      )}
    </CorpoDaTela>
  );
}
