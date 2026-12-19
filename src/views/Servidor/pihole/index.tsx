import { useState } from 'react';
import { Box, Skeleton } from '@mui/material';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { piholeService } from '../../../services/pihole';
import type {
  AparelhoPihole,
  DominioPihole,
  FiltroConsultasPihole,
  ListaPihole,
  RankingPihole,
  ResumoPihole,
  SistemaPihole,
} from '../../../types/pihole';
import { Secao } from '../Secao';
import { ATUALIZAR_MS, useAtualizarAoPedir, useRepetir } from '../useRepetir';
import { Aparelhos } from './Aparelhos';
import { Dominios } from './Dominios';
import { Listas } from './Listas';
import { Ranking } from './Ranking';
import { Registro } from './Registro';
import { Sistema } from './Sistema';
import { Detalhes, GraficoConsultas, Kpis } from './Visao';
import { Controle } from './ControleDoPihole';
import { Secoes } from '../../../components/ui/Coluna';
import { useLeituraDoPihole } from './useLeituraDoPihole';
import { useRegraDoDominio } from './useRegraDoDominio';
import { textosDaRegra } from './dominiosDoPihole';

const ATUALIZAR_DEVAGAR_MS = 5 * 60_000;
const ID_REGISTRO = 'pihole-registro';

const lerRanking = () => piholeService.ranking(10);

export function Pihole({ pedidoAtualizar }: Readonly<{ pedidoAtualizar: number }>) {
  const resumo = useLeituraDoPihole<ResumoPihole>(piholeService.resumo);
  const ranking = useLeituraDoPihole<RankingPihole>(lerRanking);
  const dominios = useLeituraDoPihole<DominioPihole[]>(piholeService.dominios);
  const listas = useLeituraDoPihole<ListaPihole[]>(piholeService.listas);
  const aparelhos = useLeituraDoPihole<AparelhoPihole[]>(piholeService.aparelhos);
  const sistema = useLeituraDoPihole<SistemaPihole>(piholeService.sistema);
  const [filtro, setFiltro] = useState<FiltroConsultasPihole>({});
  const regra = useRegraDoDominio(dominios.recarregar);
  const textos = textosDaRegra(regra.regra);

  useRepetir(resumo.repetir, ATUALIZAR_MS);
  useRepetir(ranking.repetir, ATUALIZAR_MS);
  // quase não mudam: lidas devagar
  useRepetir(dominios.repetir, ATUALIZAR_DEVAGAR_MS);
  useRepetir(listas.repetir, ATUALIZAR_DEVAGAR_MS);
  useRepetir(aparelhos.repetir, ATUALIZAR_DEVAGAR_MS);
  useRepetir(sistema.repetir, ATUALIZAR_DEVAGAR_MS);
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

  const r = resumo.dado;
  const info = 'Atualiza a cada 2 s';

  return (
    <>
      <Secao id="pihole-agora" titulo="Agora" info={info} erro={resumo.erro}>
        <Secoes>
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
        </Secoes>
      </Secao>

      <Secao id="pihole-ranking" titulo="Ranking" info="Últimas 24 h" erro={ranking.erro}>
        <Ranking ranking={ranking.dado} carregando={ranking.carregando} onFiltrar={filtrar} onRegra={regra.pedir} />
      </Secao>

      <Box id={ID_REGISTRO} sx={{ scrollMarginTop: 80 }}>
        <Secao id="pihole-consultas" titulo="Consultas">
          <Registro filtro={filtro} onFiltro={setFiltro} onRegra={regra.pedir} pedidoAtualizar={pedidoAtualizar} />
        </Secao>
      </Box>

      <Secao id="pihole-dominios" titulo="Bloquear e permitir" erro={dominios.erro ?? listas.erro}>
        <Secoes>
          <Dominios dominios={dominios.dado ?? []} carregando={dominios.carregando} onMudou={dominios.recarregar} />
          <Listas listas={listas.dado ?? []} carregando={listas.carregando} onMudou={listas.recarregar} />
        </Secoes>
      </Secao>

      <Secao id="pihole-aparelhos" titulo="Aparelhos" erro={aparelhos.erro}>
        <Aparelhos aparelhos={aparelhos.dado ?? []} carregando={aparelhos.carregando} onFiltrar={filtrar} />
      </Secao>

      <Secao id="pihole-sistema" titulo="Sistema" erro={sistema.erro}>
        <Sistema sistema={sistema.dado} carregando={sistema.carregando} onMudou={sistema.recarregar} />
      </Secao>

      <ConfirmDialog
        open={regra.regra !== null}
        title={textos.titulo}
        description={textos.descricao}
        confirmLabel={textos.botao}
        destructive={regra.regra?.tipo === 'BLOQUEADO'}
        loading={regra.salvando}
        error={regra.erro}
        onConfirm={regra.aplicar}
        onClose={regra.fechar}
      />
    </>
  );
}
