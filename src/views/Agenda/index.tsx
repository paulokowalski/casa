import { useEffect, useMemo, useState } from 'react';
import { useAoVoltar } from '../../hooks/useAoVoltar';
import { useExclusaoAdiada } from '../../hooks/useExclusaoAdiada';
import { useParametrosDaUrl } from '../../hooks/useParametrosDaUrl';
import { Box, IconButton, LinearProgress, useMediaQuery, useTheme } from '@mui/material';
import { Dica } from '../../components/ui/Dica';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import { PageHeader } from '../../components/ui/PageHeader';
import { SectionCard } from '../../components/ui/SectionCard';
import { Carregando } from '../../components/ui/Carregando';
import { AvisoErro } from '../../components/ui/AvisoErro';
import { FloatingAction } from '../../components/ui/FloatingAction';
import type { AcaoPrincipal } from '../../components/ui/acaoPrincipal';
import { useAvisosDoSistema } from '../../contexts/AvisosContext';
import { useToast } from '../../contexts/ToastContext';
import { agendaService } from '../../services/agenda';
import type { ItemAgenda, TipoItemAgenda } from '../../types/agenda';
import { seRepete } from '../../lib/itemDaAgenda';
import { comParametros } from '../../utils/filtrosNaUrl';
import { andar, diasDaVisao, visaoInicial, type Visao } from './calendario';
import {
  alvoDaExclusao,
  anoEMesDe,
  compromissoVazio,
  dataDepoisDeSalvar,
  dataDoNovoCompromisso,
  itensDaTela,
  mensagemDaExclusao,
  paraEditar,
  periodoDaBusca,
  semOsOcultos,
  separarAlvo,
  type Exclusao,
} from './telaDaAgenda';
import { alternarTipo, filtrarTela, parametroDosOcultos, tiposOcultos } from './filtroDaAgenda';
import { BarraDaAgenda } from './BarraDaAgenda';
import { CompromissoDialog, type Edicao } from './CompromissoDialog';
import { ConfiguracaoDialog } from './ConfiguracaoDialog';
import { FaixaDoGoogle } from './FaixaDoGoogle';
import { FiltroDeTipos } from './FiltroDeTipos';
import { DetalhesItem } from './DetalhesItem';
import { ExcluirRepeticaoDialog } from './ExcluirRepeticaoDialog';
import { VistasDaAgenda } from './VistasDaAgenda';
import { useAgora } from './useAgora';
import { useItensDaAgenda } from './useItensDaAgenda';
import { useArrasteParaAndar } from './useArrasteParaAndar';
import { CorpoDaTela } from '../../components/ui/Coluna';
import { mensagemDoErro } from '../../utils/erros';

const ALTURA_DA_BARRA = 4;

export function AgendaView() {
  const { hoje, minutosAgora } = useAgora();
  const theme = useTheme();
  const celular = useMediaQuery(theme.breakpoints.down('sm'), { noSsr: true });
  const [params, trocarParametros] = useParametrosDaUrl();
  const visao = visaoInicial(params.get('visao'), celular);
  const mudarVisao = (v: Visao) => trocarParametros((atuais) => comParametros(atuais, { visao: v }));
  const parametroOcultar = params.get('ocultar');
  const ocultos = useMemo(() => tiposOcultos(parametroOcultar), [parametroOcultar]);
  const ocultar = (novos: TipoItemAgenda[]) =>
    trocarParametros((atuais) => comParametros(atuais, { ocultar: parametroDosOcultos(novos) }));

  const [ref, setRef] = useState(hoje);
  const [aberto, setAberto] = useState<ItemAgenda | null>(null);
  const [escolhendo, setEscolhendo] = useState<ItemAgenda | null>(null);
  const [edicao, setEdicao] = useState<Edicao | null>(null);
  const [configurando, setConfigurando] = useState(false);
  const [versaoDoGoogle, setVersaoDoGoogle] = useState(0);
  const [marcando, setMarcando] = useState(false);
  const { notify } = useToast();
  const { recarregar: recarregarAvisos } = useAvisosDoSistema();

  const dias = useMemo(() => diasDaVisao(visao, ref), [visao, ref]);
  const { de, ate } = periodoDaBusca(visao, dias, hoje);
  const { itens, erro, temItens, carregando, carregar, marcarNaHora } = useItensDaAgenda(de, ate);
  const agendaMudou = () => {
    carregar();
    recarregarAvisos();
  };

  const pedeHoje = params.get('dia') === 'hoje';
  useEffect(() => {
    if (!pedeHoje) return;
    setRef(hoje);
    trocarParametros((atuais) => comParametros(atuais, { dia: null }));
  }, [pedeHoje, hoje, trocarParametros]);

  const conferirGoogle = () => setVersaoDoGoogle((v) => v + 1);
  const fecharConfiguracao = () => {
    setConfigurando(false);
    conferirGoogle();
    recarregarAvisos();
  };
  useAoVoltar(() => {
    carregar();
    conferirGoogle();
  });
  const {
    ocultos: excluindo,
    excluir,
    esquecerApagados,
  } = useExclusaoAdiada({
    apagar: (alvo, config) => {
      const { id, data } = separarAlvo(alvo);
      const pedido = data ? agendaService.pularData(id, data, config) : agendaService.excluir(id, config);
      return pedido.then(recarregarAvisos);
    },
    aoApagar: carregar,
  });

  const { tipos, porDia, paraTras, quantosOcultos, diasComOcultos } = useMemo(
    () => filtrarTela(itensDaTela(semOsOcultos(itens, excluindo), visao, dias, hoje), dias, ocultos),
    [itens, excluindo, visao, dias, hoje, ocultos],
  );

  // o item aberto acompanha o recarregar (ex.: marcado como feito)
  const abertoAtual = aberto && (itens.find((i) => i.chave === aberto.chave) ?? aberto);

  const andarNaVisao = (passos: 1 | -1) => setRef((r) => andar(visao, r, passos));
  const arraste = useArrasteParaAndar(andarNaVisao);

  const verDia = (d: string) => {
    setRef(d);
    mudarVisao('programacao');
  };

  async function editar(i: ItemAgenda) {
    if (!i.compromissoId) return;
    try {
      const c = await agendaService.compromisso(i.compromissoId);
      setAberto(null);
      setEdicao({ id: i.compromissoId, dados: paraEditar(c) });
    } catch (e) {
      notify(mensagemDoErro(e, 'Não foi possível abrir o compromisso.'), 'error');
    }
  }

  async function marcar(i: ItemAgenda, feito: boolean) {
    if (!i.compromissoId) return;
    setMarcando(true);
    marcarNaHora(i.chave, feito);
    try {
      await agendaService.concluir(i.compromissoId, feito);
    } catch (e) {
      marcarNaHora(i.chave, !feito);
      notify(mensagemDoErro(e, 'Não foi possível marcar o compromisso.'), 'error');
    } finally {
      agendaMudou();
      setMarcando(false);
    }
  }

  const excluirItem = (i: ItemAgenda, exclusao: Exclusao) => {
    if (!i.compromissoId) return;
    setEscolhendo(null);
    const alvo = alvoDaExclusao(i.compromissoId, exclusao === 'SO_ESTA_DATA' ? i.data : undefined);
    excluir(alvo, mensagemDaExclusao(i, exclusao));
  };

  const pedirExclusao = (i: ItemAgenda) => {
    setAberto(null);
    if (seRepete(i)) setEscolhendo(i);
    else excluirItem(i, 'TUDO');
  };

  const mostraVistas = temItens || (carregando && visao !== 'programacao');
  const { ano: anoRef, mes: mesRef } = anoEMesDe(ref);

  const principal: AcaoPrincipal = {
    label: 'Marcar',
    icon: <AddRoundedIcon />,
    onClick: () => setEdicao({ id: null, dados: compromissoVazio(dataDoNovoCompromisso(ref, hoje)) }),
  };

  return (
    <CorpoDaTela>
      <PageHeader
        principal={principal}
        section="Família"
        title="Agenda"
        subtitle="Seus compromissos, contas, fatura e as datas das crianças"
        actions={
          <Dica title="Alertas no Telegram">
            <IconButton aria-label="Configurar a agenda" onClick={() => setConfigurando(true)}>
              <SettingsOutlinedIcon />
            </IconButton>
          </Dica>
        }
      />

      <FaixaDoGoogle versao={versaoDoGoogle} aoConfigurar={() => setConfigurando(true)} />

      <SectionCard>
        <BarraDaAgenda
          visao={visao}
          dataOlhada={ref}
          irParaHoje={() => setRef(hoje)}
          andar={andarNaVisao}
          mudarVisao={mudarVisao}
        />
        {erro && <AvisoErro mensagem={erro} tentar={carregar} />}
        <FiltroDeTipos
          tipos={tipos}
          ocultos={ocultos}
          quantosOcultos={quantosOcultos}
          carregando={carregando}
          aoAlternar={(tipo) => ocultar(alternarTipo(ocultos, tipo))}
          aoMostrarTudo={() => ocultar([])}
        />
        {visao !== 'programacao' && (
          <Box sx={{ height: ALTURA_DA_BARRA }}>
            {carregando && <LinearProgress aria-label="Carregando a agenda" />}
          </Box>
        )}
        <div {...arraste}>
          {visao === 'programacao' && carregando && <Carregando mensagem="Carregando a agenda" />}
          {mostraVistas && (
            <VistasDaAgenda
              visao={visao}
              dias={dias}
              ano={anoRef}
              mes={mesRef}
              hoje={hoje}
              minutosAgora={minutosAgora}
              porDia={porDia}
              diasComOcultos={diasComOcultos}
              paraTras={paraTras}
              aoAbrir={setAberto}
              aoVerDia={verDia}
            />
          )}
        </div>
      </SectionCard>

      <FloatingAction {...principal} />

      <DetalhesItem
        item={abertoAtual}
        hoje={hoje}
        ocupado={marcando}
        onFechar={() => setAberto(null)}
        aoMarcar={marcar}
        aoEditar={editar}
        aoExcluir={pedirExclusao}
      />
      <ExcluirRepeticaoDialog item={escolhendo} onFechar={() => setEscolhendo(null)} aoEscolher={excluirItem} />
      <CompromissoDialog
        edicao={edicao}
        ocultos={excluindo}
        onFechar={() => setEdicao(null)}
        onSalvo={(salvo) => {
          setRef(dataDepoisDeSalvar(edicao?.id != null, salvo, ref));
          setEdicao(null);
          esquecerApagados();
          agendaMudou();
        }}
      />
      <ConfiguracaoDialog
        aberto={configurando}
        onFechar={fecharConfiguracao}
        onSalva={() => {
          fecharConfiguracao();
          carregar();
        }}
      />
    </CorpoDaTela>
  );
}
