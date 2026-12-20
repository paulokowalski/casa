import { useCallback, useEffect, useRef, useState } from 'react';
import { Box, Button, Skeleton } from '@mui/material';
import { SectionCard } from '../../../components/ui/SectionCard';
import { EmptyState } from '../../../components/ui/EmptyState';
import { AvisoErro } from '../../../components/ui/AvisoErro';
import { piholeService } from '../../../services/pihole';
import type { ConsultaPihole, FiltroConsultasPihole } from '../../../types/pihole';
import { ms } from '../formatos';
import { controleDePedidos } from '../controleDePedidos';
import { ATUALIZAR_MS, useAtualizarAoPedir, useRepetir } from '../useRepetir';
import { DataTable, type DataColumn } from '../../../components/ui/DataTable';
import { CartaoDaLinha } from './CartaoDaLinha';
import { LINHAS_POR_PAGINA, NUMERO, TABELA_PIHOLE } from './tabela';
import type { PedirRegra } from './Ranking';
import { horaCompleta, numeroBR } from './rotulos';
import { FiltrosDoRegistro } from './FiltrosDoRegistro';
import { Aparelho, BotaoDaRegra, Dominio, Situacao } from './CelulasDoRegistro';
import { nomeDoAparelho } from './registro';
import { mensagemDoErro } from '../../../utils/erros';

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
        .catch((e: unknown) => pedidos.vale(meu) && setErro(mensagemDoErro(e)))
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
      <FiltrosDoRegistro key={JSON.stringify(filtro)} inicial={filtro} onBuscar={onFiltro} />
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
                    <span>{nomeDoAparelho(c)}</span>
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
