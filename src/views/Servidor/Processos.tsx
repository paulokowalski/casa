import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Button, FormControlLabel, InputAdornment, Skeleton, Stack, Switch, TextField } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import PauseIcon from '@mui/icons-material/Pause';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import { SectionCard } from '../../components/ui/SectionCard';
import { servidorService } from '../../services/servidor';
import type { ServidorProcessos } from '../../types/servidor';
import { Secao } from './Secao';
import { ATUALIZAR_MS, useAtualizarAoPedir, useRepetir } from './useRepetir';
import {
  LINHAS_INICIAIS,
  infoDosProcessos,
  processosVisiveis,
  proximaOrdem,
  type Coluna,
  type Ordem,
} from './processos';
import { ResumoDosProcessos } from './ResumoDosProcessos';
import { TabelaDeProcessos } from './TabelaDeProcessos';
import { mensagemDoErro } from '../../utils/erros';

/** Aba Processos: o htop do servidor, lido a cada 2 segundos. */
export function Processos({ pedidoAtualizar }: Readonly<{ pedidoAtualizar: number }>) {
  const [dados, setDados] = useState<ServidorProcessos | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [pausado, setPausado] = useState(false);
  const [filtro, setFiltro] = useState('');
  const [mostrarKernel, setMostrarKernel] = useState(false);
  const [ordem, setOrdem] = useState<Ordem>({ coluna: 'cpuPct', desc: true });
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
      .catch((e: unknown) => {
        if (valeAinda()) setErro(mensagemDoErro(e));
      });
  }, []);
  const lerSeAtivo = useCallback(() => {
    if (!pausado) ler();
  }, [pausado, ler]);
  useRepetir(lerSeAtivo, ATUALIZAR_MS);
  useAtualizarAoPedir(pedidoAtualizar, ler);

  const visiveis = useMemo(
    () => (dados ? processosVisiveis(dados.processos, { filtro, mostrarKernel, ordem }) : []),
    [dados, filtro, mostrarKernel, ordem],
  );
  const linhas = todos ? visiveis : visiveis.slice(0, LINHAS_INICIAIS);

  const ordenarPor = (coluna: Coluna) => setOrdem((o) => proximaOrdem(o, coluna));

  const info = infoDosProcessos(dados?.lidoEm ?? null, pausado);

  return (
    <Secao id="processos" titulo="Processos" info={info} erro={erro}>
      {dados ? <ResumoDosProcessos dados={dados} /> : <Skeleton variant="rounded" height={180} />}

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
        <TabelaDeProcessos linhas={linhas} lido={dados !== null} ordem={ordem} aoOrdenar={ordenarPor} />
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
