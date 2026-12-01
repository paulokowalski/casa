import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  IconButton,
  Link,
  ListItemIcon,
  Menu,
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
} from '@mui/material';
import { Carregando } from '../../components/ui/Carregando';
import { AvisoErro } from '../../components/ui/AvisoErro';
import RefreshIcon from '@mui/icons-material/Refresh';
import SellOutlinedIcon from '@mui/icons-material/SellOutlined';
import TrendingDownOutlinedIcon from '@mui/icons-material/TrendingDownOutlined';
import FunctionsOutlinedIcon from '@mui/icons-material/FunctionsOutlined';
import FlagOutlinedIcon from '@mui/icons-material/FlagOutlined';
import AddIcon from '@mui/icons-material/Add';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import PauseCircleOutlineIcon from '@mui/icons-material/PauseCircleOutlineOutlined';
import PlayCircleOutlineIcon from '@mui/icons-material/PlayCircleOutlineOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlineOutlined';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip as ChartTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { PageHeader } from '../../components/ui/PageHeader';
import { SectionCard } from '../../components/ui/SectionCard';
import { KpiCard } from '../../components/ui/KpiCard';
import { EmptyState } from '../../components/ui/EmptyState';
import { StatusPill } from '../../components/ui/StatusPill';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { axisProps, gridProps, tooltipProps, yAxisProps } from '../../components/charts/chartTheme';
import { colors } from '../../styles/colors';
import { precosService } from '../../services/precos';
import type { OfertaPreco, PainelPrecos, ProdutoInput, ProdutoMonitorado } from '../../types/precos';
import { formatCurrency } from '../../utils/format';
import { FormProduto } from './FormProduto';

/** O robô busca a cada poucas horas; não adianta ler com mais frequência que isso. */
const ATUALIZAR_MS = 5 * 60_000;

/** Dias de histórico no gráfico; '0' = tudo. Acima de 31 dias a API manda o menor preço de cada dia. */
type Periodo = '7' | '30' | '90' | '0';

const brl = (v: number) => formatCurrency(v, Number.isInteger(v));
const dataHora = (iso: string) =>
  new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

function regraAlerta(p: ProdutoMonitorado): string {
  const partes = [];
  if (p.precoAlvo) partes.push(`chegar a ${brl(p.precoAlvo)}`);
  partes.push(`ficar ${p.quedaPct}% abaixo da média`);
  return `Avisa ao ${partes.join(' ou ')}`;
}

function paraInput(p: ProdutoMonitorado, ativo: boolean): ProdutoInput {
  return {
    nome: p.nome,
    ativo,
    termoBusca: p.termoBusca,
    deveConter: p.deveConter,
    naoConter: p.naoConter,
    precoAlvo: p.precoAlvo,
    precoMinimo: p.precoMinimo,
    quedaPct: p.quedaPct,
  };
}

function Grafico({ produto, porDia }: Readonly<{ produto: ProdutoMonitorado; porDia: boolean }>) {
  const dados = useMemo(
    () => produto.pontos.map((p) => ({ t: new Date(p.em).getTime(), preco: p.preco, loja: p.loja })),
    [produto.pontos],
  );
  if (dados.length === 0) return <EmptyState message="Nenhuma busca neste período." compact />;
  const alvo = produto.precoAlvo;

  return (
    <Box sx={{ height: { xs: 220, md: 260 } }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={dados} margin={{ top: 12, right: 12, left: 4, bottom: 0 }}>
          <CartesianGrid {...gridProps} />
          <XAxis
            dataKey="t"
            type="number"
            scale="time"
            domain={['dataMin', 'dataMax']}
            {...axisProps}
            minTickGap={36}
            tickFormatter={(t: number) => new Date(t).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}
          />
          <YAxis
            {...yAxisProps}
            width={80}
            domain={['auto', 'auto']}
            tickFormatter={(v: number) => formatCurrency(v, true)}
          />
          <ChartTooltip
            {...tooltipProps}
            cursor={{ stroke: colors.chart.axis }}
            labelFormatter={(t) =>
              porDia
                ? `Menor preço de ${new Date(Number(t)).toLocaleDateString('pt-BR')}`
                : new Date(Number(t)).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
            }
            formatter={(v, _nome, item) => [
              brl(Number(v)),
              (item?.payload as { loja?: string | null } | undefined)?.loja ?? 'Preço',
            ]}
          />
          {alvo && (
            <ReferenceLine
              y={alvo}
              stroke={colors.chart.success}
              strokeDasharray="6 4"
              label={{
                value: `alvo ${brl(alvo)}`,
                position: 'insideTopRight',
                fill: colors.chart.success,
                fontSize: 12,
              }}
            />
          )}
          <Line
            dataKey="preco"
            type="stepAfter"
            stroke={colors.chart.series[0]}
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 4 }}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </Box>
  );
}

interface AcoesProduto {
  onEditar: (p: ProdutoMonitorado) => void;
  onPausar: (p: ProdutoMonitorado) => void;
  onExcluir: (p: ProdutoMonitorado) => void;
}

/** Menu ⋮ de um produto: editar, pausar/retomar e excluir. */
function MenuProduto({
  produto,
  onEditar,
  onPausar,
  onExcluir,
}: Readonly<{ produto: ProdutoMonitorado } & AcoesProduto>) {
  const [ancora, setAncora] = useState<HTMLElement | null>(null);
  const fechar = () => setAncora(null);
  const fazer = (f: (p: ProdutoMonitorado) => void) => () => {
    fechar();
    f(produto);
  };
  return (
    <>
      <IconButton
        aria-label={`Ações do produto ${produto.nome}`}
        onClick={(e) => setAncora(e.currentTarget)}
        size="small"
      >
        <MoreVertIcon />
      </IconButton>
      <Menu anchorEl={ancora} open={Boolean(ancora)} onClose={fechar}>
        <MenuItem onClick={fazer(onEditar)}>
          <ListItemIcon>
            <EditOutlinedIcon fontSize="small" />
          </ListItemIcon>
          Editar
        </MenuItem>
        <MenuItem onClick={fazer(onPausar)}>
          <ListItemIcon>
            {produto.ativo ? <PauseCircleOutlineIcon fontSize="small" /> : <PlayCircleOutlineIcon fontSize="small" />}
          </ListItemIcon>
          {produto.ativo ? 'Pausar monitoramento' : 'Retomar monitoramento'}
        </MenuItem>
        <MenuItem onClick={fazer(onExcluir)} sx={{ color: 'error.main' }}>
          <ListItemIcon sx={{ color: 'inherit' }}>
            <DeleteOutlineIcon fontSize="small" />
          </ListItemIcon>
          Excluir
        </MenuItem>
      </Menu>
    </>
  );
}

function Filtros({ produto }: Readonly<{ produto: ProdutoMonitorado }>) {
  const itens: [string, string][] = [
    ['Pesquisa', produto.termoBusca],
    ['Precisa ter', produto.deveConter.join(', ') || 'qualquer anúncio'],
    ['Não pode ter', produto.naoConter.join(', ') || '—'],
    ['Ignora abaixo de', produto.precoMinimo ? brl(produto.precoMinimo) : '—'],
  ];
  return (
    <Box
      component="dl"
      sx={{
        m: 0,
        display: 'grid',
        gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', md: 'repeat(4, minmax(0, 1fr))' },
        gap: 1.5,
      }}
    >
      {itens.map(([rotulo, valor]) => (
        <Box key={rotulo} sx={{ minWidth: 0 }}>
          <Typography component="dt" variant="caption" sx={{ color: 'text.secondary' }}>
            {rotulo}
          </Typography>
          <Typography component="dd" variant="body2" sx={{ m: 0, fontWeight: 500, overflowWrap: 'anywhere' }}>
            {valor}
          </Typography>
        </Box>
      ))}
    </Box>
  );
}

/** Melhor oferta de cada fonte na última busca; a primeira (mais barata) é a que vale para o preço atual. */
function OfertasPorFonte({ ofertas }: Readonly<{ ofertas: OfertaPreco[] }>) {
  return (
    <Box>
      <Typography variant="subtitle2" sx={{ mb: 1 }}>
        Última busca em cada fonte
      </Typography>
      <TableContainer>
        <Table size="small" aria-label="Melhor oferta de cada fonte na última busca">
          <TableHead>
            <TableRow>
              <TableCell>Fonte</TableCell>
              <TableCell>Loja</TableCell>
              <TableCell align="right">Preço</TableCell>
              <TableCell sx={{ display: { xs: 'none', md: 'table-cell' } }}>Anúncio</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {ofertas.map((o, i) => (
              <TableRow key={o.fonte}>
                <TableCell>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    {o.fonte}
                    {i === 0 && ofertas.length > 1 && <StatusPill tone="success">Mais barato</StatusPill>}
                  </Box>
                </TableCell>
                <TableCell>{o.loja ?? '—'}</TableCell>
                <TableCell align="right" sx={{ fontWeight: i === 0 ? 700 : 500, whiteSpace: 'nowrap' }}>
                  {o.url ? (
                    <Link href={o.url} target="_blank" rel="noopener noreferrer" underline="hover">
                      {brl(o.preco)}
                    </Link>
                  ) : (
                    brl(o.preco)
                  )}
                </TableCell>
                <TableCell
                  sx={{ display: { xs: 'none', md: 'table-cell' }, color: 'text.secondary', overflowWrap: 'anywhere' }}
                >
                  {o.titulo ?? '—'}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}

function CartaoProduto({
  produto,
  porDia,
  ...acoes
}: Readonly<{ produto: ProdutoMonitorado; porDia: boolean } & AcoesProduto>) {
  const r = produto.resumo;
  const falta = r && produto.precoAlvo ? r.ultimo.preco - produto.precoAlvo : null;
  const variacaoMedia = r?.media30Dias ? (r.ultimo.preco / r.media30Dias - 1) * 100 : null;

  return (
    <SectionCard
      title={produto.nome}
      subtitle={regraAlerta(produto)}
      action={
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          <StatusPill tone="success">Monitorando</StatusPill>
          <MenuProduto produto={produto} {...acoes} />
        </Box>
      }
    >
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
        <Filtros produto={produto} />
        {r === null ? (
          <EmptyState message="Ainda sem buscas: o robô confere os produtos novos a cada minuto." compact />
        ) : (
          <>
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', md: 'repeat(4, minmax(0, 1fr))' },
                gap: { xs: 1.5, md: 2 },
              }}
            >
              <KpiCard
                label="Melhor preço agora"
                tone="brand"
                icon={<SellOutlinedIcon />}
                value={brl(r.ultimo.preco)}
                footer={`${r.ultimo.loja ?? '?'} (${r.ultimo.fonte}) · ${dataHora(r.ultimo.em)}`}
              />
              <KpiCard
                label="Menor já visto"
                tone="success"
                icon={<TrendingDownOutlinedIcon />}
                value={brl(r.minimo.preco)}
                footer={`${r.minimo.loja ?? '?'} em ${dataHora(r.minimo.em)}`}
              />
              <KpiCard
                label="Média 30 dias"
                tone="info"
                icon={<FunctionsOutlinedIcon />}
                value={r.media30Dias ? brl(r.media30Dias) : '—'}
                footer={
                  variacaoMedia === null
                    ? `${r.buscas} busca${r.buscas === 1 ? '' : 's'}`
                    : `agora ${variacaoMedia > 0 ? '+' : ''}${variacaoMedia.toFixed(1).replace('.', ',')}% · ${r.buscas} buscas`
                }
              />
              <KpiCard
                label="Distância do alvo"
                tone={falta !== null && falta <= 0 ? 'success' : 'warning'}
                icon={<FlagOutlinedIcon />}
                value={falta === null ? '—' : falta <= 0 ? 'No alvo!' : `+${brl(Math.round(falta * 100) / 100)}`}
                footer={produto.precoAlvo ? `alvo ${brl(produto.precoAlvo)}` : 'sem preço-alvo'}
              />
            </Box>
            <Grafico produto={produto} porDia={porDia} />
            {r.fontes?.length > 0 ? (
              <OfertasPorFonte ofertas={r.fontes} />
            ) : (
              r.ultimo.url && (
                <Typography variant="body2">
                  {r.ultimo.titulo && (
                    <Box component="span" sx={{ color: 'text.secondary' }}>
                      {r.ultimo.titulo} ·{' '}
                    </Box>
                  )}
                  <Link href={r.ultimo.url} target="_blank" rel="noopener noreferrer" underline="hover">
                    Abrir a melhor oferta
                  </Link>
                </Typography>
              )
            )}
          </>
        )}
      </Box>
    </SectionCard>
  );
}

export function PrecosView() {
  const [dados, setDados] = useState<PainelPrecos | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [periodo, setPeriodo] = useState<Periodo>('30');
  const seq = useRef(0);

  const ler = useCallback(() => {
    const minha = ++seq.current;
    precosService
      .painel(Number(periodo))
      .then((d) => {
        if (minha !== seq.current) return;
        setDados(d);
        setErro(null);
      })
      .catch((e: Error) => {
        if (minha === seq.current) setErro(e.message);
      })
      .finally(() => {
        if (minha === seq.current) setCarregando(false);
      });
  }, [periodo]);

  useEffect(() => {
    ler();
    const timer = window.setInterval(() => {
      if (!document.hidden) ler();
    }, ATUALIZAR_MS);
    return () => window.clearInterval(timer);
  }, [ler]);

  const ativos = dados?.produtos.filter((p) => p.ativo) ?? [];
  const pausados = dados?.produtos.filter((p) => !p.ativo) ?? [];

  const [form, setForm] = useState<{ aberto: boolean; produto: ProdutoMonitorado | null }>({
    aberto: false,
    produto: null,
  });
  const [excluir, setExcluir] = useState<ProdutoMonitorado | null>(null);
  const [excluindo, setExcluindo] = useState(false);
  const [erroExcluir, setErroExcluir] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const salvo = (msg: string) => {
    setAviso(msg);
    ler();
  };

  const pausar = (p: ProdutoMonitorado) => {
    precosService
      .atualizar(p.id, paraInput(p, !p.ativo))
      .then(() => salvo(p.ativo ? `"${p.nome}" pausado.` : `"${p.nome}" voltou a ser monitorado.`))
      .catch((e: Error) => setErro(e.message));
  };

  const confirmarExclusao = () => {
    if (!excluir) return;
    setExcluindo(true);
    setErroExcluir(null);
    precosService
      .remover(excluir.id)
      .then(() => {
        salvo(`"${excluir.nome}" excluído com o histórico.`);
        setExcluir(null);
      })
      .catch((e: Error) => setErroExcluir(e.message))
      .finally(() => setExcluindo(false));
  };

  const acoes: AcoesProduto = {
    onEditar: (p) => setForm({ aberto: true, produto: p }),
    onPausar: pausar,
    onExcluir: (p) => {
      setErroExcluir(null);
      setExcluir(p);
    },
  };

  const novo = () => setForm({ aberto: true, produto: null });

  const subtitulo = dados?.geradoEm
    ? `Última busca ${dataHora(dados.geradoEm)} · a cada ${dados.intervaloHoras ?? '?'} h no Buscapé, na KaBuM! e na Eneba`
    : 'Histórico de preços do robô de preços';

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: { xs: 2, md: 3 } }}>
      <PageHeader
        section="Família"
        title="Preços"
        subtitle={subtitulo}
        actions={
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <ToggleButtonGroup
              size="small"
              exclusive
              value={periodo}
              onChange={(_, v: Periodo | null) => v && setPeriodo(v)}
              aria-label="Período do gráfico"
            >
              <ToggleButton value="7">7 dias</ToggleButton>
              <ToggleButton value="30">30 dias</ToggleButton>
              <ToggleButton value="90">90 dias</ToggleButton>
              <ToggleButton value="0">Tudo</ToggleButton>
            </ToggleButtonGroup>
            <Tooltip title="Atualizar agora">
              <IconButton onClick={ler} aria-label="Atualizar agora">
                <RefreshIcon />
              </IconButton>
            </Tooltip>
            <Button variant="contained" startIcon={<AddIcon />} onClick={novo}>
              Novo produto
            </Button>
          </Box>
        }
      />

      {erro && <AvisoErro mensagem={erro} tentar={ler} />}
      {aviso && (
        <Alert severity="success" onClose={() => setAviso(null)}>
          {aviso} O robô confere os produtos a cada minuto e já busca o que for novo.
        </Alert>
      )}
      {dados?.desatualizado && (
        <Alert severity="warning">
          {dados.geradoEm
            ? 'O robô de preços não grava há mais de duas rodadas. Confira o container robo-precos.'
            : 'O robô de preços ainda não gravou nenhuma busca. Confira o container robo-precos.'}
        </Alert>
      )}

      {carregando && !dados ? (
        <Carregando linhas={4} />
      ) : dados && ativos.length === 0 ? (
        <SectionCard>
          <EmptyState
            message="Nenhum produto sendo monitorado."
            action={
              <Button variant="contained" startIcon={<AddIcon />} onClick={novo}>
                Novo produto
              </Button>
            }
          />
        </SectionCard>
      ) : (
        ativos.map((p) => <CartaoProduto key={p.id} produto={p} porDia={dados?.agrupamento === 'dia'} {...acoes} />)
      )}

      {dados && dados.alertas.length > 0 && (
        <SectionCard title="Alertas enviados" subtitle="Preços bons avisados no Telegram">
          <TableContainer sx={{ overflowX: 'auto' }}>
            <Table size="small" aria-label="Alertas enviados">
              <TableHead>
                <TableRow>
                  <TableCell>Quando</TableCell>
                  <TableCell>Produto</TableCell>
                  <TableCell align="right">Preço</TableCell>
                  <TableCell>Loja</TableCell>
                  <TableCell>Motivo</TableCell>
                  <TableCell />
                </TableRow>
              </TableHead>
              <TableBody>
                {dados.alertas.map((a) => (
                  <TableRow key={`${a.produtoId}|${a.em}`}>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>{dataHora(a.em)}</TableCell>
                    <TableCell>{a.produto}</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 600, whiteSpace: 'nowrap' }}>
                      {brl(a.preco)}
                    </TableCell>
                    <TableCell>{a.loja ?? '—'}</TableCell>
                    <TableCell sx={{ minWidth: 200 }}>{a.motivos}</TableCell>
                    <TableCell>
                      {a.url && (
                        <Link href={a.url} target="_blank" rel="noopener noreferrer" underline="hover">
                          ver
                        </Link>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </SectionCard>
      )}

      {pausados.length > 0 && (
        <SectionCard title="Produtos pausados" subtitle="O robô não busca, mas o histórico fica guardado">
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            {pausados.map((p) => (
              <Box key={p.id} sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                <Box sx={{ flex: 1, minWidth: 0, display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'baseline' }}>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {p.nome}
                  </Typography>
                  <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                    {p.resumo
                      ? `último ${brl(p.resumo.ultimo.preco)} · menor ${brl(p.resumo.minimo.preco)}`
                      : 'sem buscas'}
                    {p.precoAlvo ? ` · alvo ${brl(p.precoAlvo)}` : ''}
                  </Typography>
                </Box>
                <MenuProduto produto={p} {...acoes} />
              </Box>
            ))}
          </Box>
        </SectionCard>
      )}

      <FormProduto
        open={form.aberto}
        produto={form.produto}
        onClose={() => setForm({ aberto: false, produto: null })}
        onSalvo={() => salvo(form.produto ? `"${form.produto.nome}" salvo.` : 'Produto cadastrado.')}
      />

      <ConfirmDialog
        open={excluir !== null}
        title="Excluir produto"
        description={
          <>
            O robô para de buscar <b>{excluir?.nome}</b> e o histórico de preços e alertas é apagado. Para só parar por
            um tempo, use <i>Pausar</i>.
          </>
        }
        confirmLabel="Excluir"
        destructive
        loading={excluindo}
        error={erroExcluir}
        onConfirm={confirmarExclusao}
        onClose={() => setExcluir(null)}
      />
    </Box>
  );
}
