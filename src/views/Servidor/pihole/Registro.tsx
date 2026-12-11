import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Box, Button, IconButton, MenuItem, Skeleton, TextField, Typography, Stack } from '@mui/material';
import { Dica } from '../../../components/ui/Dica';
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
import { controleDePedidos } from '../controleDePedidos';
import { ATUALIZAR_MS, useAtualizarAoPedir, useRepetir } from '../useRepetir';
import { DataTable, type DataColumn } from '../../../components/ui/DataTable';
import { CartaoDaLinha, TextoCortado } from './CartaoDaLinha';
import { LINHAS_POR_PAGINA, NUMERO, TABELA_PIHOLE } from './tabela';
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

function Dominio({ c }: Readonly<{ c: ConsultaPihole }>) {
  return (
    <>
      <TextoCortado texto={c.dominio ?? '—'} />
      {c.cname && (
        <Typography variant="caption" component="div" sx={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
          via {c.cname}
        </Typography>
      )}
    </>
  );
}

function Aparelho({ c }: Readonly<{ c: ConsultaPihole }>) {
  if (!c.clienteNome || c.clienteNome === c.clienteIp) return <>{c.clienteIp ?? '—'}</>;
  return (
    <>
      <Box>{c.clienteNome}</Box>
      <Typography variant="caption">{c.clienteIp}</Typography>
    </>
  );
}

function Situacao({ c }: Readonly<{ c: ConsultaPihole }>) {
  return (
    <StatusPill size="sm" tone={tomSituacao(c.situacao, c.bloqueada)} title={c.servidorDns ?? undefined}>
      {rotuloSituacao(c.situacao)}
    </StatusPill>
  );
}

function BotaoDaRegra({ c, onRegra }: Readonly<{ c: ConsultaPihole; onRegra: PedirRegra }>) {
  if (!c.dominio) return null;
  const dominio = c.dominio;
  return (
    <Dica title={c.bloqueada ? 'Permitir este domínio' : 'Bloquear este domínio'}>
      <IconButton
        size="small"
        aria-label={`${c.bloqueada ? 'Permitir' : 'Bloquear'} ${dominio}`}
        onClick={() => onRegra(dominio, c.bloqueada ? 'PERMITIDO' : 'BLOQUEADO')}
      >
        {c.bloqueada ? <CheckCircleOutlineIcon fontSize="small" /> : <BlockOutlinedIcon fontSize="small" />}
      </IconButton>
    </Dica>
  );
}

function colunasDoRegistro(onRegra: PedirRegra): DataColumn<ConsultaPihole>[] {
  return [
    { id: 'hora', header: 'Hora', cellSx: NUMERO, render: (c) => horaCompleta(c.hora) },
    { id: 'dominio', header: 'Domínio', cellSx: { maxWidth: 360 }, render: (c) => <Dominio c={c} /> },
    { id: 'aparelho', header: 'Aparelho', cellSx: { whiteSpace: 'nowrap' }, render: (c) => <Aparelho c={c} /> },
    { id: 'tipo', header: 'Tipo', render: (c) => c.tipo ?? '—' },
    { id: 'situacao', header: 'Situação', render: (c) => <Situacao c={c} /> },
    { id: 'resposta', header: 'Resposta', align: 'right', cellSx: NUMERO, render: (c) => ms(c.respostaMs) },
    { id: 'regra', header: '', align: 'right', render: (c) => <BotaoDaRegra c={c} onRegra={onRegra} /> },
  ];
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
  const [pedidos] = useState(controleDePedidos);
  // Só se atualiza sozinho na primeira página e sem leitura manual em curso, para não tirar a pessoa da página.
  const noTopo = useRef(false);

  const ler = useCallback(
    (novaPagina: number, cursorAtual: number | null, sozinho = false) => {
      const meu = pedidos.iniciar();
      if (!sozinho) {
        noTopo.current = false;
        setCarregando(true);
      }
      piholeService
        .consultas({
          ...filtro,
          inicio: novaPagina * LINHAS_POR_PAGINA,
          cursor: cursorAtual,
          quantidade: LINHAS_POR_PAGINA,
        })
        .then((p) => {
          if (!pedidos.vale(meu)) return;
          setConsultas(p.consultas);
          setPagina(novaPagina);
          setCursor(p.cursor);
          setFiltradas(p.filtradas);
          setErro(null);
        })
        .catch((e: Error) => pedidos.vale(meu) && setErro(e.message))
        .finally(() => {
          if (!pedidos.vale(meu)) return;
          pedidos.terminar(meu);
          noTopo.current = novaPagina === 0;
          setCarregando(false);
        });
    },
    [filtro, pedidos],
  );

  const recarregar = useCallback(() => ler(0, null), [ler]);
  useEffect(recarregar, [recarregar]);
  useAtualizarAoPedir(pedidoAtualizar, recarregar);
  const atualizarSozinho = useCallback(() => {
    if (noTopo.current && !pedidos.ocupado()) ler(0, null, true);
  }, [ler, pedidos]);
  useRepetir(atualizarSozinho, ATUALIZAR_MS);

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
        <Box sx={{ mt: 1 }}>
          <DataTable
            ariaLabel="Registro de consultas"
            {...TABELA_PIHOLE}
            columns={colunasDoRegistro(onRegra)}
            rows={consultas}
            loading={carregando}
            getRowKey={(c) => `${c.id}-${c.hora}`}
            serverPagination={{ total: filtradas, page: pagina, onPage: (p) => ler(p, cursor) }}
            renderMobileRow={(c) => (
              <CartaoDaLinha
                acao={<BotaoDaRegra c={c} onRegra={onRegra} />}
                detalhes={
                  <>
                    <Situacao c={c} />
                    <Box component="span" sx={NUMERO}>
                      {horaCompleta(c.hora)}
                    </Box>
                    <span>{c.clienteNome || c.clienteIp || '—'}</span>
                  </>
                }
              >
                <Dominio c={c} />
              </CartaoDaLinha>
            )}
          />
        </Box>
      )}
    </SectionCard>
  );
}
