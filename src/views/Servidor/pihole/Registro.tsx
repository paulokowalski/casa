import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import {
  Box,
  Button,
  IconButton,
  MenuItem,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
  Stack,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import BlockOutlinedIcon from '@mui/icons-material/BlockOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutlineOutlined';
import { SectionCard } from '../../../components/ui/SectionCard';
import { StatusPill } from '../../../components/ui/StatusPill';
import { EmptyState } from '../../../components/ui/EmptyState';
import { AvisoErro } from '../../../components/ui/AvisoErro';
import { piholeService } from '../../../services/pihole';
import type { ConsultaPihole, FiltroConsultasPihole } from '../../../types/pihole';
import { ms } from '../formatos';
import { useAtualizarAoPedir } from '../useRepetir';
import { Paginacao } from './Paginacao';
import { LINHAS_POR_PAGINA } from './paginas';
import type { PedirRegra } from './Ranking';
import { FILTRO_SITUACOES, FILTRO_TIPOS, horaCompleta, numeroBR, rotuloSituacao, tomSituacao } from './rotulos';

const TODOS = '';

function Filtros({
  inicial,
  onBuscar,
}: Readonly<{ inicial: FiltroConsultasPihole; onBuscar: (f: FiltroConsultasPihole) => void }>) {
  const [dominio, setDominio] = useState(inicial.dominio ?? '');
  const [cliente, setCliente] = useState(inicial.cliente ?? '');
  const [situacao, setSituacao] = useState(inicial.situacao ?? TODOS);
  const [tipo, setTipo] = useState(inicial.tipo ?? TODOS);

  const buscar = (e: FormEvent) => {
    e.preventDefault();
    onBuscar({
      dominio: dominio.trim() || undefined,
      cliente: cliente.trim() || undefined,
      situacao: situacao || undefined,
      tipo: tipo || undefined,
    });
  };
  const limpar = () => {
    setDominio('');
    setCliente('');
    setSituacao(TODOS);
    setTipo(TODOS);
    onBuscar({});
  };

  return (
    <Box
      component="form"
      onSubmit={buscar}
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', lg: '2fr 1.2fr 1.4fr 1fr auto' },
        gap: 1.5,
        alignItems: 'center',
        px: 3,
        pt: 2,
      }}
    >
      <TextField
        size="small"
        label="Domínio"
        placeholder="*.google.com"
        value={dominio}
        onChange={(e) => setDominio(e.target.value)}
      />
      <TextField
        size="small"
        label="Aparelho (IP)"
        placeholder="192.168.1.*"
        value={cliente}
        onChange={(e) => setCliente(e.target.value)}
      />
      <TextField select size="small" label="Situação" value={situacao} onChange={(e) => setSituacao(e.target.value)}>
        <MenuItem value={TODOS}>Todas</MenuItem>
        {FILTRO_SITUACOES.map((s) => (
          <MenuItem key={s} value={s}>
            {rotuloSituacao(s)}
          </MenuItem>
        ))}
      </TextField>
      <TextField select size="small" label="Tipo" value={tipo} onChange={(e) => setTipo(e.target.value)}>
        <MenuItem value={TODOS}>Todos</MenuItem>
        {FILTRO_TIPOS.map((t) => (
          <MenuItem key={t} value={t}>
            {t}
          </MenuItem>
        ))}
      </TextField>
      <Stack direction="row" spacing={1}>
        <Button type="submit" variant="contained" startIcon={<SearchIcon />}>
          Buscar
        </Button>
        <Button onClick={limpar}>Limpar</Button>
      </Stack>
    </Box>
  );
}

function Linha({ c, onRegra }: Readonly<{ c: ConsultaPihole; onRegra: PedirRegra }>) {
  return (
    <TableRow hover>
      <TableCell sx={{ pl: 3, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>
        {horaCompleta(c.hora)}
      </TableCell>
      <TableCell sx={{ maxWidth: 360 }}>
        <Box sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={c.dominio ?? undefined}>
          {c.dominio ?? '—'}
        </Box>
        {c.cname && (
          <Typography variant="caption" component="div" sx={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
            via {c.cname}
          </Typography>
        )}
      </TableCell>
      <TableCell sx={{ whiteSpace: 'nowrap' }}>
        {c.clienteNome && c.clienteNome !== c.clienteIp ? (
          <>
            <Box>{c.clienteNome}</Box>
            <Typography variant="caption">{c.clienteIp}</Typography>
          </>
        ) : (
          (c.clienteIp ?? '—')
        )}
      </TableCell>
      <TableCell>{c.tipo ?? '—'}</TableCell>
      <TableCell>
        <StatusPill size="sm" tone={tomSituacao(c.situacao, c.bloqueada)} title={c.servidorDns ?? undefined}>
          {rotuloSituacao(c.situacao)}
        </StatusPill>
      </TableCell>
      <TableCell align="right" sx={{ whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>
        {ms(c.respostaMs)}
      </TableCell>
      <TableCell align="right" sx={{ pr: 2 }}>
        {c.dominio && (
          <Tooltip title={c.bloqueada ? 'Permitir este domínio' : 'Bloquear este domínio'}>
            <IconButton
              size="small"
              aria-label={`${c.bloqueada ? 'Permitir' : 'Bloquear'} ${c.dominio}`}
              onClick={() => c.dominio && onRegra(c.dominio, c.bloqueada ? 'PERMITIDO' : 'BLOQUEADO')}
            >
              {c.bloqueada ? <CheckCircleOutlineIcon fontSize="small" /> : <BlockOutlinedIcon fontSize="small" />}
            </IconButton>
          </Tooltip>
        )}
      </TableCell>
    </TableRow>
  );
}

interface RegistroProps {
  filtro: FiltroConsultasPihole;
  onFiltro: (f: FiltroConsultasPihole) => void;
  onRegra: PedirRegra;
  pedidoAtualizar: number;
}

export function Registro({ filtro, onFiltro, onRegra, pedidoAtualizar }: Readonly<RegistroProps>) {
  const [consultas, setConsultas] = useState<ConsultaPihole[]>([]);
  const [cursor, setCursor] = useState<number | null>(null);
  const [pagina, setPagina] = useState(0);
  const [filtradas, setFiltradas] = useState(0);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const pedido = useRef(0);

  const ler = useCallback(
    (novaPagina: number, cursorAtual: number | null) => {
      const meu = ++pedido.current;
      setCarregando(true);
      piholeService
        .consultas({
          ...filtro,
          inicio: novaPagina * LINHAS_POR_PAGINA,
          cursor: cursorAtual,
          quantidade: LINHAS_POR_PAGINA,
        })
        .then((p) => {
          if (meu !== pedido.current) return;
          setConsultas(p.consultas);
          setPagina(novaPagina);
          setCursor(p.cursor);
          setFiltradas(p.filtradas);
          setErro(null);
        })
        .catch((e: Error) => meu === pedido.current && setErro(e.message))
        .finally(() => meu === pedido.current && setCarregando(false));
    },
    [filtro],
  );

  const recarregar = useCallback(() => ler(0, null), [ler]);
  useEffect(recarregar, [recarregar]);
  useAtualizarAoPedir(pedidoAtualizar, recarregar);

  return (
    <SectionCard
      title="Registro de consultas"
      subtitle={`Da mais nova para a mais antiga · ${numeroBR(filtradas)} encontradas`}
      action={
        <Button size="small" onClick={recarregar} disabled={carregando}>
          Atualizar
        </Button>
      }
      padding="flush"
    >
      <Filtros key={JSON.stringify(filtro)} inicial={filtro} onBuscar={onFiltro} />
      {erro && (
        <Box sx={{ px: 3, pt: 2 }}>
          <AvisoErro mensagem={erro} />
        </Box>
      )}
      {carregando && consultas.length === 0 ? (
        <Box sx={{ p: 3 }}>
          <Skeleton variant="rounded" height={240} />
        </Box>
      ) : consultas.length === 0 ? (
        <Box sx={{ p: 3 }}>
          <EmptyState message="Nenhuma consulta com esses filtros." compact />
        </Box>
      ) : (
        <Box sx={{ overflowX: 'auto', mt: 1, opacity: carregando ? 0.6 : 1 }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={{ pl: 3 }}>Hora</TableCell>
                <TableCell>Domínio</TableCell>
                <TableCell>Aparelho</TableCell>
                <TableCell>Tipo</TableCell>
                <TableCell>Situação</TableCell>
                <TableCell align="right">Resposta</TableCell>
                <TableCell sx={{ pr: 2 }} />
              </TableRow>
            </TableHead>
            <TableBody>
              {consultas.map((c) => (
                <Linha key={`${c.id}-${c.hora}`} c={c} onRegra={onRegra} />
              ))}
            </TableBody>
          </Table>
        </Box>
      )}
      <Paginacao total={filtradas} pagina={pagina} onPagina={(p) => ler(p, cursor)} />
    </SectionCard>
  );
}
