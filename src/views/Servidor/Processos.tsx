import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  Box,
  Button,
  Chip,
  FormControlLabel,
  InputAdornment,
  Skeleton,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TableSortLabel,
  TextField,
  Typography,
  Stack,
} from '@mui/material';
import { Dica } from '../../components/ui/Dica';
import SearchIcon from '@mui/icons-material/Search';
import PauseIcon from '@mui/icons-material/Pause';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import { SectionCard } from '../../components/ui/SectionCard';
import { servidorService } from '../../services/servidor';
import type { ProcessoServidor, ServidorProcessos } from '../../types/servidor';
import { Barra } from './Agora';
import { Secao } from './Secao';
import { bytes, duracao, numero, pct, tomCarga, tomUso } from './formatos';
import { ATUALIZAR_MS, useAtualizarAoPedir, useRepetir } from './useRepetir';
import { Grade } from '../../components/ui/Grade';

const LINHAS_INICIAIS = 60;

type Coluna =
  'pid' | 'usuario' | 'cpuPct' | 'memoriaPct' | 'memoriaBytes' | 'tempoCpuSegundos' | 'estado' | 'container' | 'nome';

const COLUNAS: { id: Coluna; rotulo: string; numerica?: boolean; soComputador?: boolean }[] = [
  { id: 'pid', rotulo: 'PID', numerica: true, soComputador: true },
  { id: 'usuario', rotulo: 'Usuário', soComputador: true },
  { id: 'cpuPct', rotulo: 'CPU%', numerica: true },
  { id: 'memoriaPct', rotulo: 'MEM%', numerica: true },
  { id: 'memoriaBytes', rotulo: 'RES', numerica: true, soComputador: true },
  { id: 'tempoCpuSegundos', rotulo: 'Tempo', numerica: true, soComputador: true },
  { id: 'estado', rotulo: 'S', soComputador: true },
  { id: 'container', rotulo: 'Container' },
  { id: 'nome', rotulo: 'Comando' },
];

const ESTADOS: Record<string, string> = {
  R: 'Rodando',
  S: 'Dormindo',
  D: 'Esperando disco',
  Z: 'Zumbi',
  T: 'Parado',
  t: 'Parado (depuração)',
  I: 'Ocioso',
  X: 'Encerrado',
};

const soComputador = { display: { xs: 'none', md: 'table-cell' } } as const;

/** 3725.4 → "1:02:05" (como a coluna TIME+ do htop, sem os centésimos). */
function tempoCpu(segundos: number): string {
  const h = Math.floor(segundos / 3600);
  const m = Math.floor((segundos % 3600) / 60);
  const s = Math.floor(segundos % 60);
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${m}:${ss}`;
}

function comparar(a: ProcessoServidor, b: ProcessoServidor, coluna: Coluna): number {
  const va = a[coluna];
  const vb = b[coluna];
  if (typeof va === 'number' && typeof vb === 'number') return va - vb;
  return String(va ?? '').localeCompare(String(vb ?? ''), 'pt-BR');
}

function Medidor({ rotulo, valor, texto }: Readonly<{ rotulo: string; valor: number; texto: ReactNode }>) {
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: '3.5rem 1fr auto', alignItems: 'center', gap: 1 }}>
      <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace' }}>
        {rotulo}
      </Typography>
      <Barra valor={valor} tom={tomUso(valor)} />
      <Typography
        variant="caption"
        sx={{ fontFamily: 'monospace', textAlign: 'right', minWidth: '4.5rem', fontVariantNumeric: 'tabular-nums' }}
      >
        {texto}
      </Typography>
    </Box>
  );
}

function Resumo({ dados }: Readonly<{ dados: ServidorProcessos }>) {
  const memPct = dados.memoriaTotal > 0 ? (100 * dados.memoriaUsada) / dados.memoriaTotal : 0;
  const swapPct = dados.swapTotal > 0 ? (100 * dados.swapUsada) / dados.swapTotal : 0;
  const nucleos = dados.nucleosPct.length;
  return (
    <Grade colunas={{ xs: 1, md: 2 }} sx={{ gap: 2 }}>
      <SectionCard title="CPU" subtitle={`${pct(dados.cpuPct)} no total · ${nucleos} núcleos`}>
        <Grade colunas={{ xs: 1, sm: 2 }} sx={{ columnGap: 2, rowGap: 0.75 }}>
          {dados.nucleosPct.map((v, i) => (
            <Medidor key={i} rotulo={`CPU ${i}`} valor={v} texto={pct(v)} />
          ))}
        </Grade>
      </SectionCard>
      <SectionCard title="Memória e carga">
        <Stack spacing={1}>
          <Medidor rotulo="Mem" valor={memPct} texto={`${bytes(dados.memoriaUsada)} / ${bytes(dados.memoriaTotal)}`} />
          <Medidor
            rotulo="Swap"
            valor={swapPct}
            texto={dados.swapTotal > 0 ? `${bytes(dados.swapUsada)} / ${bytes(dados.swapTotal)}` : 'sem swap'}
          />
          <Typography variant="caption" color="text.secondary">
            Buffers e cache: {bytes(dados.memoriaCache)}
          </Typography>
          <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', mt: 0.5 }}>
            <Chip
              size="small"
              color={tomCarga(dados.carga[0], nucleos) === 'error' ? 'error' : 'default'}
              label={`Carga ${dados.carga.map((c) => numero(c)).join(' · ')}`}
            />
            <Chip size="small" label={`${dados.tarefas} processos · ${dados.threads} threads`} />
            <Chip size="small" label={`${dados.rodando} rodando`} />
            <Chip size="small" label={`Ligado há ${duracao(dados.uptimeSegundos)}`} />
          </Stack>
        </Stack>
      </SectionCard>
    </Grade>
  );
}

/** Aba Processos: o htop do servidor, lido a cada 2 segundos. */
export function Processos({ pedidoAtualizar }: Readonly<{ pedidoAtualizar: number }>) {
  const [dados, setDados] = useState<ServidorProcessos | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [pausado, setPausado] = useState(false);
  const [filtro, setFiltro] = useState('');
  const [mostrarKernel, setMostrarKernel] = useState(false);
  const [ordem, setOrdem] = useState<{ coluna: Coluna; desc: boolean }>({ coluna: 'cpuPct', desc: true });
  const [todos, setTodos] = useState(false);

  // Só a resposta do pedido mais recente vale, e nenhuma muda a tela enquanto está pausada: uma resposta lenta
  // não sobrescreve outra mais nova.
  const ultimoPedido = useRef(0);
  const pausadoAgora = useRef(pausado);
  useEffect(() => {
    pausadoAgora.current = pausado;
  }, [pausado]);
  const ler = useCallback(() => {
    const pedido = ++ultimoPedido.current;
    const valeAinda = () => pedido === ultimoPedido.current && !pausadoAgora.current;
    servidorService
      .processos()
      .then((d) => {
        if (!valeAinda()) return;
        setDados(d);
        setErro(null);
      })
      .catch((e: Error) => {
        if (valeAinda()) setErro(e.message);
      });
  }, []);
  const lerSeAtivo = useCallback(() => {
    if (!pausado) ler();
  }, [pausado, ler]);
  useRepetir(lerSeAtivo, ATUALIZAR_MS);
  useAtualizarAoPedir(pedidoAtualizar, ler);

  const visiveis = useMemo(() => {
    if (!dados) return [];
    const termo = filtro.trim().toLowerCase();
    return dados.processos
      .filter((p) => mostrarKernel || !p.kernel)
      .filter(
        (p) =>
          !termo ||
          [p.nome, p.comando, p.usuario, p.container, String(p.pid)].some((v) => v?.toLowerCase().includes(termo)),
      )
      .sort((a, b) => (ordem.desc ? -1 : 1) * comparar(a, b, ordem.coluna) || a.pid - b.pid);
  }, [dados, filtro, mostrarKernel, ordem]);
  const linhas = todos ? visiveis : visiveis.slice(0, LINHAS_INICIAIS);

  const ordenarPor = (coluna: Coluna) =>
    setOrdem((o) => ({
      coluna,
      desc: o.coluna === coluna ? !o.desc : coluna !== 'nome' && coluna !== 'usuario' && coluna !== 'container',
    }));

  const info = dados
    ? `Lido às ${dados.lidoEm.slice(11, 19)} · ${pausado ? 'pausado' : 'atualiza a cada 2 s'}`
    : 'Atualiza a cada 2 s';

  return (
    <Secao id="processos" titulo="Processos" info={info} erro={erro}>
      {dados ? <Resumo dados={dados} /> : <Skeleton variant="rounded" height={180} />}

      <Stack direction="row" spacing={1.5} sx={{ flexWrap: 'wrap', alignItems: 'center' }}>
        <TextField
          size="small"
          placeholder="Filtrar por nome, comando, usuário, container ou PID"
          value={filtro}
          onChange={(e) => setFiltro(e.target.value)}
          sx={{ flex: '1 1 260px', maxWidth: 480 }}
          slotProps={{
            htmlInput: { 'aria-label': 'Filtrar processos' },
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" />
                </InputAdornment>
              ),
            },
          }}
        />
        <FormControlLabel
          control={<Switch checked={mostrarKernel} onChange={(e) => setMostrarKernel(e.target.checked)} />}
          label="Threads do kernel"
        />
        <Button
          variant="outlined"
          size="small"
          startIcon={pausado ? <PlayArrowIcon /> : <PauseIcon />}
          onClick={() => setPausado((p) => !p)}
        >
          {pausado ? 'Continuar' : 'Pausar'}
        </Button>
      </Stack>

      <SectionCard padding="flush">
        <TableContainer
          sx={{
            // altura limitada também no celular: a barra horizontal fica no pé da caixa, sempre à vista
            maxHeight: '70vh',
            // barra desenhada pelo site: o Chrome (inclusive no Android) não a esconde enquanto não rola
            '&::-webkit-scrollbar': { height: 10, width: 10 },
            '&::-webkit-scrollbar-thumb': { bgcolor: 'action.disabled', borderRadius: 5 },
          }}
        >
          <Table size="small" stickyHeader aria-label="Processos do servidor">
            <TableHead>
              <TableRow>
                {COLUNAS.map((c) => (
                  <TableCell
                    key={c.id}
                    align={c.numerica ? 'right' : 'left'}
                    sortDirection={ordem.coluna === c.id ? (ordem.desc ? 'desc' : 'asc') : false}
                    sx={c.soComputador ? soComputador : undefined}
                  >
                    <TableSortLabel
                      active={ordem.coluna === c.id}
                      direction={ordem.coluna === c.id && !ordem.desc ? 'asc' : 'desc'}
                      onClick={() => ordenarPor(c.id)}
                    >
                      {c.rotulo}
                    </TableSortLabel>
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody sx={{ '& td': { fontFamily: 'monospace', fontSize: '0.75rem', py: 0.5 } }}>
              {linhas.map((p) => (
                <TableRow key={p.pid} hover>
                  <TableCell align="right" sx={soComputador}>
                    {p.pid}
                  </TableCell>
                  <TableCell sx={soComputador}>{p.usuario}</TableCell>
                  <TableCell
                    align="right"
                    sx={{ color: p.cpuPct >= 50 ? 'error.main' : p.cpuPct >= 10 ? 'warning.main' : undefined }}
                  >
                    {numero(p.cpuPct, 1)}
                  </TableCell>
                  <TableCell align="right">{numero(p.memoriaPct, 1)}</TableCell>
                  <TableCell align="right" sx={soComputador}>
                    {bytes(p.memoriaBytes)}
                  </TableCell>
                  <TableCell align="right" sx={soComputador}>
                    {tempoCpu(p.tempoCpuSegundos)}
                  </TableCell>
                  <TableCell sx={soComputador}>
                    <Dica title={ESTADOS[p.estado] ?? p.estado}>
                      <span>{p.estado}</span>
                    </Dica>
                  </TableCell>
                  <TableCell>{p.container}</TableCell>
                  <TableCell sx={{ maxWidth: { xs: 320, md: 560 } }}>
                    <Dica title={p.comando ?? p.nome} placement="bottom-start">
                      <Box
                        component="span"
                        sx={{
                          display: 'block',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          color: p.kernel ? 'text.secondary' : undefined,
                        }}
                      >
                        <Box component="strong" sx={{ fontWeight: 600 }}>
                          {p.nome}
                        </Box>
                        {p.comando && ` ${p.comando}`}
                      </Box>
                    </Dica>
                  </TableCell>
                </TableRow>
              ))}
              {dados && linhas.length === 0 && (
                <TableRow>
                  <TableCell colSpan={COLUNAS.length} align="center" sx={{ py: 3 }}>
                    Nenhum processo com esse filtro.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
        {visiveis.length > LINHAS_INICIAIS && (
          <Stack direction="row" sx={{ justifyContent: 'center', p: 1 }}>
            <Button size="small" onClick={() => setTodos((t) => !t)}>
              {todos ? `Mostrar só os ${LINHAS_INICIAIS} primeiros` : `Mostrar todos (${visiveis.length})`}
            </Button>
          </Stack>
        )}
      </SectionCard>
    </Secao>
  );
}
