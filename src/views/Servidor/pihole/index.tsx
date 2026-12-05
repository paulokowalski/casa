import { useCallback, useState } from 'react';
import { Box, Skeleton } from '@mui/material';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { useToast } from '../../../contexts/ToastContext';
import { piholeService } from '../../../services/pihole';
import type {
  AparelhoPihole,
  DominioPihole,
  FiltroConsultasPihole,
  ListaPihole,
  RankingPihole,
  ResumoPihole,
  SistemaPihole,
  TipoDominio,
} from '../../../types/pihole';
import { Secao } from '../Secao';
import { useAtualizarAoPedir, useRepetir } from '../useRepetir';
import { Aparelhos } from './Aparelhos';
import { Dominios } from './Dominios';
import { Listas } from './Listas';
import { Ranking } from './Ranking';
import { Registro } from './Registro';
import { Sistema } from './Sistema';
import { Controle, Detalhes, GraficoConsultas, Kpis } from './Visao';

const ATUALIZAR_RESUMO_MS = 30_000;
const ATUALIZAR_RANKING_MS = 60_000;
const ATUALIZAR_DEVAGAR_MS = 5 * 60_000;
const ID_REGISTRO = 'pihole-registro';

/** Lê uma parte do Pi-hole e guarda o dado, o carregamento e o erro. */
function useLeitura<T>(ler: () => Promise<T>) {
  const [dado, setDado] = useState<T | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const recarregar = useCallback(() => {
    ler()
      .then((d) => {
        setDado(d);
        setErro(null);
      })
      .catch((e: Error) => setErro(e.message))
      .finally(() => setCarregando(false));
  }, [ler]);
  return { dado, setDado, carregando, erro, recarregar };
}

const lerRanking = () => piholeService.ranking(10);

interface Regra {
  dominio: string;
  tipo: TipoDominio;
}

export function Pihole({ pedidoAtualizar }: Readonly<{ pedidoAtualizar: number }>) {
  const { notify } = useToast();
  const resumo = useLeitura<ResumoPihole>(piholeService.resumo);
  const ranking = useLeitura<RankingPihole>(lerRanking);
  const dominios = useLeitura<DominioPihole[]>(piholeService.dominios);
  const listas = useLeitura<ListaPihole[]>(piholeService.listas);
  const aparelhos = useLeitura<AparelhoPihole[]>(piholeService.aparelhos);
  const sistema = useLeitura<SistemaPihole>(piholeService.sistema);
  const [filtro, setFiltro] = useState<FiltroConsultasPihole>({});
  const [regra, setRegra] = useState<Regra | null>(null);
  const [salvandoRegra, setSalvandoRegra] = useState(false);
  const [erroRegra, setErroRegra] = useState<string | null>(null);

  useRepetir(resumo.recarregar, ATUALIZAR_RESUMO_MS);
  useRepetir(ranking.recarregar, ATUALIZAR_RANKING_MS);
  useRepetir(dominios.recarregar, ATUALIZAR_DEVAGAR_MS);
  useRepetir(listas.recarregar, ATUALIZAR_DEVAGAR_MS);
  useRepetir(aparelhos.recarregar, ATUALIZAR_DEVAGAR_MS);
  useRepetir(sistema.recarregar, ATUALIZAR_DEVAGAR_MS);
  useAtualizarAoPedir(
    pedidoAtualizar,
    resumo.recarregar,
    ranking.recarregar,
    dominios.recarregar,
    listas.recarregar,
    aparelhos.recarregar,
    sistema.recarregar,
  );

  const filtrar = (f: FiltroConsultasPihole) => {
    setFiltro(f);
    document.getElementById(ID_REGISTRO)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const pedirRegra = (dominio: string, tipo: TipoDominio) => {
    setErroRegra(null);
    setRegra({ dominio, tipo });
  };

  const aplicarRegra = () => {
    if (!regra) return;
    setSalvandoRegra(true);
    setErroRegra(null);
    piholeService
      .adicionarDominio({ dominio: regra.dominio, tipo: regra.tipo, forma: 'EXATO' })
      .then(() => {
        notify(`${regra.dominio} ${regra.tipo === 'PERMITIDO' ? 'permitido' : 'bloqueado'}`, 'success');
        setRegra(null);
        dominios.recarregar();
      })
      .catch((e: Error) => setErroRegra(e.message))
      .finally(() => setSalvandoRegra(false));
  };

  const r = resumo.dado;
  const info = 'Atualiza a cada 30 s';

  return (
    <>
      <Secao id="pihole-agora" titulo="Agora" info={info} erro={resumo.erro}>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: { xs: 2, md: 2.5 } }}>
          <Kpis r={r} carregando={resumo.carregando} />
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1fr) minmax(0, 2fr)' },
              gap: { xs: 2, md: 2.5 },
            }}
          >
            <Controle
              bloqueio={r?.bloqueio}
              listasAtualizadasEm={r?.listaDeBloqueio.atualizadaEm}
              onBloqueio={(b) => {
                if (r) resumo.setDado({ ...r, bloqueio: b });
              }}
              onListasAtualizadas={() => {
                resumo.recarregar();
                listas.recarregar();
              }}
            />
            {r ? <GraficoConsultas r={r} /> : resumo.carregando && <Skeleton variant="rounded" height={280} />}
          </Box>
          {r && <Detalhes r={r} />}
        </Box>
      </Secao>

      <Secao id="pihole-ranking" titulo="Ranking" info="Últimas 24 h" erro={ranking.erro}>
        <Ranking ranking={ranking.dado} carregando={ranking.carregando} onFiltrar={filtrar} onRegra={pedirRegra} />
      </Secao>

      <Box id={ID_REGISTRO} sx={{ scrollMarginTop: 80 }}>
        <Secao id="pihole-consultas" titulo="Consultas">
          <Registro filtro={filtro} onFiltro={setFiltro} onRegra={pedirRegra} pedidoAtualizar={pedidoAtualizar} />
        </Secao>
      </Box>

      <Secao id="pihole-dominios" titulo="Bloquear e permitir" erro={dominios.erro ?? listas.erro}>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: { xs: 2, md: 2.5 } }}>
          <Dominios dominios={dominios.dado ?? []} carregando={dominios.carregando} onMudou={dominios.recarregar} />
          <Listas listas={listas.dado ?? []} carregando={listas.carregando} onMudou={listas.recarregar} />
        </Box>
      </Secao>

      <Secao id="pihole-aparelhos" titulo="Aparelhos" erro={aparelhos.erro}>
        <Aparelhos aparelhos={aparelhos.dado ?? []} carregando={aparelhos.carregando} onFiltrar={filtrar} />
      </Secao>

      <Secao id="pihole-sistema" titulo="Sistema" erro={sistema.erro}>
        <Sistema sistema={sistema.dado} carregando={sistema.carregando} onMudou={sistema.recarregar} />
      </Secao>

      <ConfirmDialog
        open={regra !== null}
        title={regra?.tipo === 'PERMITIDO' ? 'Permitir o domínio?' : 'Bloquear o domínio?'}
        description={
          regra?.tipo === 'PERMITIDO'
            ? `${regra.dominio} deixa de ser bloqueado em todos os aparelhos da casa.`
            : `${regra?.dominio ?? ''} passa a ser bloqueado em todos os aparelhos da casa. Se algo parar de funcionar, remova em "Bloquear e permitir".`
        }
        confirmLabel={regra?.tipo === 'PERMITIDO' ? 'Permitir' : 'Bloquear'}
        destructive={regra?.tipo === 'BLOQUEADO'}
        loading={salvandoRegra}
        error={erroRegra}
        onConfirm={aplicarRegra}
        onClose={() => setRegra(null)}
      />
    </>
  );
}
