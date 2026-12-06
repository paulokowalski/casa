import { useEffect, useMemo, useState } from 'react';
import {
  Box,
  Button,
  ButtonBase,
  InputAdornment,
  LinearProgress,
  MenuItem,
  Paper,
  Stack,
  TablePagination,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
} from '@mui/material';
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutlineOutlined';
import SearchIcon from '@mui/icons-material/Search';
import ShoppingBagOutlinedIcon from '@mui/icons-material/ShoppingBagOutlined';
import UndoOutlinedIcon from '@mui/icons-material/UndoOutlined';
import { Carregando } from '../../components/ui/Carregando';
import { AvisoErro } from '../../components/ui/AvisoErro';
import { EmptyState } from '../../components/ui/EmptyState';
import { IconBadge } from '../../components/ui/IconBadge';
import { StatusPill } from '../../components/ui/StatusPill';
import { useToast } from '../../contexts/ToastContext';
import { cartoesService } from '../../services/cartoes';
import type { Cartao, FaturaDoCartao, ParcelaDaFatura } from '../../types/cartoes';
import { palette, surface, tones } from '../../styles/tokens';
import { rotuloBotaoPagina } from '../../utils/paginacao';
import { formatCurrency, formatDateBR, MONTHS_PT, MONTHS_SHORT_PT } from '../../utils/format';
import { Grade } from '../../components/ui/Grade';

const hoje = new Date();
const ANO_ATUAL = hoje.getFullYear();
const MES_ATUAL = hoje.getMonth() + 1;
const chave = (ano: number, mes: number) => ano * 12 + mes;
const CHAVE_ATUAL = chave(ANO_ATUAL, MES_ATUAL);
const ALTURA_BARRAS = 140;
const POR_PAGINA = [10, 25, 50];

type Tipo = 'todas' | 'parceladas' | 'avista' | 'estornos';

function doTipo(p: ParcelaDaFatura, tipo: Tipo): boolean {
  if (tipo === 'parceladas') return p.numeroParcelas > 1;
  if (tipo === 'avista') return p.numeroParcelas <= 1;
  if (tipo === 'estornos') return p.valor < 0;
  return true;
}

const nomeMes = (mes: number) => MONTHS_PT[mes - 1];
const parcelas = (n: number) => `${n} ${n === 1 ? 'parcela' : 'parcelas'}`;
const somar = (lista: { total: number }[]) => lista.reduce((t, f) => t + f.total, 0);
const somarValores = (lista: ParcelaDaFatura[]) => lista.reduce((t, p) => t + p.valor, 0);
const normalizar = (texto: string) => texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

function vencimento(ano: number, mes: number, dia: number | null): string | null {
  if (!dia) return null;
  const ultimoDia = new Date(ano, mes, 0).getDate();
  const d = String(Math.min(dia, ultimoDia)).padStart(2, '0');
  return `${d}/${String(mes).padStart(2, '0')}/${ano}`;
}

function mesInicial(faturas: FaturaDoCartao[]): { ano: number; mes: number } {
  const atual = faturas.find((f) => chave(f.ano, f.mes) === CHAVE_ATUAL);
  const proxima = [...faturas].reverse().find((f) => chave(f.ano, f.mes) > CHAVE_ATUAL);
  const escolhida = atual ?? proxima ?? faturas[0];
  return { ano: escolhida.ano, mes: escolhida.mes };
}

export function FaturasDoCartao({ cartao }: Readonly<{ cartao: Cartao }>) {
  const [faturas, setFaturas] = useState<FaturaDoCartao[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [tentativa, setTentativa] = useState(0);
  const [selecao, setSelecao] = useState<{ ano: number; mes: number } | null>(null);
  const [salvando, setSalvando] = useState(false);
  const { notify } = useToast();

  useEffect(() => {
    let ativo = true;
    cartoesService
      .faturas(cartao.id)
      .then((lista) => {
        if (!ativo) return;
        setFaturas(lista);
        if (lista.length > 0) setSelecao(mesInicial(lista));
      })
      .catch((e: Error) => ativo && setErro(e.message));
    return () => {
      ativo = false;
    };
  }, [cartao.id, tentativa]);

  const anos = useMemo(() => [...new Set((faturas ?? []).map((f) => f.ano))].sort((a, b) => a - b), [faturas]);

  if (erro)
    return (
      <AvisoErro
        mensagem={erro}
        tentar={() => {
          setErro(null);
          setTentativa((t) => t + 1);
        }}
      />
    );
  if (!faturas) return <Carregando />;
  if (faturas.length === 0 || !selecao)
    return <EmptyState message="Nenhuma fatura ainda: este cartão não tem compras." />;

  const doAno = faturas.filter((f) => f.ano === selecao.ano);
  const fatura = doAno.find((f) => f.mes === selecao.mes);

  async function marcar(paga: boolean) {
    if (!selecao) return;
    const { ano, mes } = selecao;
    setSalvando(true);
    try {
      const s = await cartoesService.marcarFatura(cartao.id, ano, mes, paga);
      setFaturas((lista) =>
        (lista ?? []).map((f) =>
          f.ano === ano && f.mes === mes ? { ...f, paga: s.paga, dataPagamento: s.dataPagamento } : f,
        ),
      );
      notify(
        s.paga ? `Fatura de ${nomeMes(mes)} marcada como paga.` : `Fatura de ${nomeMes(mes)} voltou a ficar em aberto.`,
      );
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Não foi possível salvar a situação da fatura.', 'error');
    } finally {
      setSalvando(false);
    }
  }

  function escolherAno(ano: number) {
    const meses = (faturas ?? []).filter((f) => f.ano === ano).map((f) => f.mes);
    const mes = ano === ANO_ATUAL && meses.includes(MES_ATUAL) ? MES_ATUAL : Math.min(...meses);
    setSelecao({ ano, mes });
  }

  return (
    <Stack spacing={3}>
      <Box
        sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 1fr) 280px' }, gap: { xs: 2, md: 3 } }}
      >
        <Resumo
          fatura={fatura}
          ano={selecao.ano}
          mes={selecao.mes}
          diaVencimento={cartao.diaVencimento}
          salvando={salvando}
          onMarcar={marcar}
        />
        <Estornos fatura={fatura} />
      </Box>

      <Paper variant="outlined" sx={{ borderRadius: 4, p: { xs: 2, md: 2.5 } }}>
        <Stack
          direction="row"
          spacing={2}
          sx={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}
        >
          <Box>
            <Typography variant="subtitle2" component="h3">
              Faturas de {selecao.ano}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {formatCurrency(somar(doAno))} no ano · clique num mês para ver a fatura · em verde, as já pagas
            </Typography>
          </Box>
          {anos.length > 1 && (
            <ToggleButtonGroup
              size="small"
              exclusive
              value={selecao.ano}
              onChange={(_e, ano: number | null) => ano !== null && escolherAno(ano)}
              aria-label="Ano"
            >
              {anos.map((a) => (
                <ToggleButton key={a} value={a} sx={{ px: 1.5 }}>
                  {a}
                </ToggleButton>
              ))}
            </ToggleButtonGroup>
          )}
        </Stack>
        <Barras
          faturas={doAno}
          ano={selecao.ano}
          mes={selecao.mes}
          onEscolher={(mes) => setSelecao({ ano: selecao.ano, mes })}
        />
      </Paper>

      <Compras fatura={fatura} ano={selecao.ano} mes={selecao.mes} />
    </Stack>
  );
}

function Resumo({
  fatura,
  ano,
  mes,
  diaVencimento,
  salvando,
  onMarcar,
}: Readonly<{
  fatura: FaturaDoCartao | undefined;
  ano: number;
  mes: number;
  diaVencimento: number | null;
  salvando: boolean;
  onMarcar: (paga: boolean) => void;
}>) {
  const t = tones.brand;
  const atual = chave(ano, mes) === CHAVE_ATUAL;
  const futura = chave(ano, mes) > CHAVE_ATUAL;
  const vence = vencimento(ano, mes, diaVencimento);
  const porPessoa = useMemo(() => {
    const totais = new Map<string, number>();
    for (const p of fatura?.parcelas ?? []) totais.set(p.pessoa, (totais.get(p.pessoa) ?? 0) + p.valor);
    return [...totais.entries()].sort((a, b) => b[1] - a[1]);
  }, [fatura]);

  return (
    <Paper
      variant="outlined"
      component="section"
      aria-label="Fatura selecionada"
      sx={{
        borderRadius: 4,
        p: { xs: 2, md: 2.5 },
        bgcolor: t.bg,
        borderColor: t.border,
        display: 'flex',
        alignItems: { xs: 'flex-start', sm: 'center' },
        justifyContent: 'space-between',
        flexDirection: { xs: 'column', sm: 'row' },
        gap: 2,
      }}
    >
      <Box sx={{ minWidth: 0 }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
          <IconBadge tone="brand" size={28}>
            <CalendarMonthOutlinedIcon />
          </IconBadge>
          <Typography variant="subtitle2" component="h3">
            Fatura de {nomeMes(mes)} de {ano}
          </Typography>
          {atual && (
            <StatusPill tone="success" size="sm">
              Mês atual
            </StatusPill>
          )}
          {futura && !fatura?.paga && (
            <StatusPill tone="info" size="sm">
              A vencer
            </StatusPill>
          )}
          {fatura?.paga && (
            <StatusPill tone="success" size="sm">
              {fatura.dataPagamento ? `Paga em ${formatDateBR(fatura.dataPagamento)}` : 'Paga'}
            </StatusPill>
          )}
          {fatura && !fatura.paga && !futura && (
            <StatusPill tone="warning" size="sm">
              Em aberto
            </StatusPill>
          )}
        </Stack>
        <Typography
          aria-label="Valor da fatura"
          sx={{
            mt: 1,
            color: t.fg,
            fontWeight: 700,
            letterSpacing: '-0.02em',
            fontSize: { xs: '1.75rem', md: '2rem' },
            lineHeight: 1.15,
          }}
        >
          {formatCurrency(fatura?.total ?? 0)}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          {fatura ? parcelas(fatura.parcelas.length) : 'Sem parcelas neste mês'}
          {vence && ` · vence em ${vence}`}
        </Typography>
        {fatura && (
          <Box sx={{ mt: 1.5 }}>
            <Button
              size="small"
              variant={fatura.paga ? 'text' : 'contained'}
              color={fatura.paga ? 'inherit' : 'primary'}
              startIcon={fatura.paga ? undefined : <CheckCircleOutlineIcon />}
              disabled={salvando}
              onClick={() => onMarcar(!fatura.paga)}
            >
              {fatura.paga ? 'Desmarcar pagamento' : 'Marcar como paga'}
            </Button>
          </Box>
        )}
      </Box>
      {porPessoa.length > 1 && (
        <Stack
          direction="row"
          spacing={0.75}
          sx={{ flexWrap: 'wrap', justifyContent: { sm: 'flex-end' }, maxWidth: { sm: '50%' } }}
        >
          {porPessoa.map(([pessoa, total]) => (
            <StatusPill key={pessoa} tone="neutral" size="sm">
              {pessoa} · {formatCurrency(total)}
            </StatusPill>
          ))}
        </Stack>
      )}
    </Paper>
  );
}

/** Soma dos estornos (parcelas com valor negativo) da fatura selecionada; já estão descontados do valor da fatura. */
function Estornos({ fatura }: Readonly<{ fatura: FaturaDoCartao | undefined }>) {
  const t = tones.success;
  const estornos = (fatura?.parcelas ?? []).filter((p) => p.valor < 0);
  const total = somarValores(estornos);
  return (
    <Paper
      variant="outlined"
      component="section"
      aria-label="Estornos da fatura"
      sx={{ borderRadius: 4, p: { xs: 2, md: 2.5 }, bgcolor: t.bg, borderColor: t.border }}
    >
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
        <IconBadge tone="success" size={28}>
          <UndoOutlinedIcon />
        </IconBadge>
        <Typography variant="subtitle2" component="h3">
          Estornos
        </Typography>
      </Stack>
      <Typography
        aria-label="Total de estornos"
        sx={{
          mt: 1,
          color: t.fg,
          fontWeight: 700,
          letterSpacing: '-0.02em',
          fontSize: { xs: '1.75rem', md: '2rem' },
          lineHeight: 1.15,
        }}
      >
        {formatCurrency(Math.abs(total))}
      </Typography>
      <Typography variant="caption" color="text.secondary">
        {estornos.length === 0
          ? 'Nenhum estorno neste mês'
          : `${estornos.length} ${estornos.length === 1 ? 'estorno' : 'estornos'} · já descontado${estornos.length === 1 ? '' : 's'} da fatura`}
      </Typography>
    </Paper>
  );
}

function Barras({
  faturas,
  ano,
  mes,
  onEscolher,
}: Readonly<{ faturas: FaturaDoCartao[]; ano: number; mes: number; onEscolher: (mes: number) => void }>) {
  const maior = Math.max(...faturas.map((f) => Math.abs(f.total)), 0) || 1;
  return (
    <Grade
      role="list"
      aria-label={`Faturas por mês de ${ano}`}
      colunas={12}
      sx={{ gap: { xs: 0.25, sm: 0.75 }, mt: 2 }}
    >
      {MONTHS_SHORT_PT.map((rotulo, i) => {
        const m = i + 1;
        const f = faturas.find((x) => x.mes === m);
        const escolhido = m === mes;
        const atual = chave(ano, m) === CHAVE_ATUAL;
        const altura = f ? Math.max(6, (Math.abs(f.total) / maior) * ALTURA_BARRAS) : 2;
        const dica = f
          ? `${nomeMes(m)} de ${ano}: ${formatCurrency(f.total)} · ${parcelas(f.parcelas.length)}${f.paga ? ' · paga' : ''}`
          : `${nomeMes(m)} de ${ano}: sem fatura`;
        let cor: string = palette.gray[200];
        if (f && escolhido) cor = palette.brand[600];
        else if (f) cor = f.paga ? palette.success[200] : palette.brand[200];
        return (
          <Box role="listitem" key={rotulo} sx={{ minWidth: 0 }}>
            <Tooltip title={dica} arrow>
              <span>
                <ButtonBase
                  disabled={!f}
                  onClick={() => onEscolher(m)}
                  aria-label={dica}
                  aria-pressed={escolhido}
                  sx={{
                    width: '100%',
                    height: ALTURA_BARRAS + 64,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'flex-end',
                    gap: 0.75,
                    borderRadius: 2,
                    pb: 0.75,
                    bgcolor: escolhido ? palette.brand[50] : 'transparent',
                    transition: 'background-color 160ms',
                    '&:hover': { bgcolor: escolhido ? palette.brand[50] : surface.subtle },
                    '&:hover .barra': f && !escolhido ? { bgcolor: palette.brand[300] } : {},
                  }}
                >
                  <Typography
                    variant="caption"
                    sx={{
                      display: { xs: 'none', sm: 'block' },
                      visibility: escolhido && f ? 'visible' : 'hidden',
                      fontWeight: 600,
                      fontSize: '0.6875rem',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {f ? formatCurrency(f.total, true) : '-'}
                  </Typography>
                  <Box
                    className="barra"
                    sx={{
                      width: '62%',
                      maxWidth: 36,
                      height: altura,
                      borderRadius: '4px 4px 0 0',
                      bgcolor: cor,
                      transition: 'height 400ms ease, background-color 160ms',
                    }}
                  />
                  <Typography
                    variant="caption"
                    sx={{
                      color: escolhido ? 'text.primary' : 'text.secondary',
                      fontWeight: escolhido ? 600 : 400,
                      fontSize: { xs: '0.625rem', sm: '0.75rem' },
                    }}
                  >
                    {rotulo}
                  </Typography>
                  <Box
                    aria-hidden="true"
                    sx={{
                      width: 5,
                      height: 5,
                      borderRadius: '50%',
                      bgcolor: atual ? palette.success[500] : 'transparent',
                    }}
                  />
                </ButtonBase>
              </span>
            </Tooltip>
          </Box>
        );
      })}
    </Grade>
  );
}

function Compras({ fatura, ano, mes }: Readonly<{ fatura: FaturaDoCartao | undefined; ano: number; mes: number }>) {
  const [busca, setBusca] = useState('');
  const [tipo, setTipo] = useState<Tipo>('todas');
  const [pessoa, setPessoa] = useState('');
  const [porPagina, setPorPagina] = useState(POR_PAGINA[0]);
  // Compra mais recente primeiro (dataCompra vem como yyyy-MM-dd, então a comparação de texto ordena por data).
  const todas = useMemo(
    () => [...(fatura?.parcelas ?? [])].sort((a, b) => b.dataCompra.localeCompare(a.dataCompra)),
    [fatura],
  );
  const pessoas = useMemo(() => [...new Set(todas.map((p) => p.pessoa))].sort(), [todas]);

  const filtradas = useMemo(() => {
    const termo = normalizar(busca);
    return todas.filter(
      (p) =>
        doTipo(p, tipo) &&
        (!pessoa || p.pessoa === pessoa) &&
        (!termo || normalizar(`${p.produto} ${p.pessoa}`).includes(termo)),
    );
  }, [todas, busca, tipo, pessoa]);

  const contexto = `${ano}-${mes}|${busca}|${tipo}|${pessoa}|${porPagina}`;
  const [pagina, setPagina] = useState({ contexto, n: 0 });
  const n = pagina.contexto === contexto ? pagina.n : 0;
  const visiveis = filtradas.slice(n * porPagina, n * porPagina + porPagina);
  const filtrando = Boolean(busca || pessoa || tipo !== 'todas');

  function limpar() {
    setBusca('');
    setTipo('todas');
    setPessoa('');
  }

  return (
    <Paper
      variant="outlined"
      component="section"
      aria-label={`Compras da fatura de ${nomeMes(mes)} de ${ano}`}
      sx={{ borderRadius: 4, overflow: 'hidden' }}
    >
      <Box sx={{ p: { xs: 2, md: 2.5 }, borderBottom: 1, borderColor: 'divider' }}>
        <Stack
          direction="row"
          spacing={2}
          sx={{ alignItems: 'baseline', justifyContent: 'space-between', flexWrap: 'wrap' }}
        >
          <Typography variant="subtitle2" component="h3">
            Compras da fatura
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {filtrando
              ? `${filtradas.length} de ${todas.length} · ${formatCurrency(somarValores(filtradas))}`
              : parcelas(todas.length)}
          </Typography>
        </Stack>
        <Box
          sx={{
            mt: 1.5,
            display: 'grid',
            gap: 1.5,
            gridTemplateColumns: { xs: '1fr', md: pessoas.length > 1 ? '1fr auto 180px' : '1fr auto' },
            alignItems: 'center',
          }}
        >
          <TextField
            size="small"
            placeholder="Buscar produto ou pessoa"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            slotProps={{
              htmlInput: { 'aria-label': 'Buscar compra' },
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon fontSize="small" />
                  </InputAdornment>
                ),
              },
            }}
          />
          <ToggleButtonGroup
            size="small"
            exclusive
            value={tipo}
            onChange={(_e, v: Tipo | null) => v && setTipo(v)}
            aria-label="Tipo de compra"
            sx={{ '& .MuiToggleButton-root': { px: 1.5, textTransform: 'none' } }}
          >
            <ToggleButton value="todas">Todas</ToggleButton>
            <ToggleButton value="parceladas">Parceladas</ToggleButton>
            <ToggleButton value="avista">À vista</ToggleButton>
            <ToggleButton value="estornos">Estornos</ToggleButton>
          </ToggleButtonGroup>
          {pessoas.length > 1 && (
            <TextField select size="small" label="Pessoa" value={pessoa} onChange={(e) => setPessoa(e.target.value)}>
              <MenuItem value="">Todas</MenuItem>
              {pessoas.map((p) => (
                <MenuItem key={p} value={p}>
                  {p}
                </MenuItem>
              ))}
            </TextField>
          )}
        </Box>
      </Box>

      {filtradas.length === 0 ? (
        <Box sx={{ p: 3, textAlign: 'center' }}>
          <Typography variant="body2" color="text.secondary">
            {todas.length === 0 ? 'Nenhuma compra nesta fatura.' : 'Nenhuma compra com esses filtros.'}
          </Typography>
          {filtrando && (
            <Button size="small" onClick={limpar} sx={{ mt: 1 }}>
              Limpar filtros
            </Button>
          )}
        </Box>
      ) : (
        <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
          {visiveis.map((p, i) => (
            <Linha key={`${p.compraId}-${p.numeroParcela}`} parcela={p} primeira={i === 0} />
          ))}
        </Box>
      )}

      {filtradas.length > POR_PAGINA[0] && (
        <TablePagination
          component="div"
          count={filtradas.length}
          page={n}
          onPageChange={(_e, p) => setPagina({ contexto, n: p })}
          rowsPerPage={porPagina}
          onRowsPerPageChange={(e) => setPorPagina(parseInt(e.target.value, 10))}
          rowsPerPageOptions={POR_PAGINA}
          labelRowsPerPage="Por página"
          getItemAriaLabel={rotuloBotaoPagina}
          labelDisplayedRows={({ from, to, count }) => `${from}–${to} de ${count}`}
          sx={{ borderTop: 1, borderColor: 'divider' }}
        />
      )}
    </Paper>
  );
}

function Linha({ parcela: p, primeira }: Readonly<{ parcela: ParcelaDaFatura; primeira: boolean }>) {
  const estorno = p.valor < 0;
  return (
    <Stack
      component="li"
      direction="row"
      spacing={1.5}
      sx={{
        alignItems: 'center',
        px: { xs: 2, md: 2.5 },
        py: 1.5,
        borderTop: primeira ? 0 : 1,
        borderColor: 'divider',
        bgcolor: estorno ? tones.success.bg : undefined,
        '&:hover': { bgcolor: estorno ? tones.success.bg : surface.subtle },
      }}
    >
      <IconBadge tone={estorno ? 'success' : 'brand'} size={36}>
        {estorno ? <UndoOutlinedIcon /> : <ShoppingBagOutlinedIcon />}
      </IconBadge>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', minWidth: 0 }}>
          <Typography sx={{ fontWeight: 500, fontSize: '0.9375rem', minWidth: 0 }} noWrap title={p.produto}>
            {p.produto}
          </Typography>
          {estorno && (
            <StatusPill tone="success" size="sm">
              Estorno
            </StatusPill>
          )}
        </Stack>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }} noWrap>
          {p.pessoa} · comprado em {formatDateBR(p.dataCompra)}
        </Typography>
      </Box>
      <Box sx={{ textAlign: 'right', flexShrink: 0, minWidth: 96 }}>
        <Typography sx={{ fontWeight: 600, fontSize: '0.9375rem', color: estorno ? tones.success.fg : undefined }}>
          {formatCurrency(p.valor)}
        </Typography>
        {p.numeroParcelas > 1 ? (
          <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', justifyContent: 'flex-end' }}>
            <LinearProgress
              variant="determinate"
              value={(p.numeroParcela / p.numeroParcelas) * 100}
              aria-label={`Parcela ${p.numeroParcela} de ${p.numeroParcelas}`}
              sx={{ width: 40, height: 4, borderRadius: 2 }}
            />
            <Typography variant="caption" color="text.secondary">
              {p.numeroParcela}/{p.numeroParcelas}
            </Typography>
          </Stack>
        ) : (
          <Typography variant="caption" color="text.secondary">
            à vista
          </Typography>
        )}
      </Box>
    </Stack>
  );
}
