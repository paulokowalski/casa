import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAoVoltar } from '../../hooks/useAoVoltar';
import { useExclusaoAdiada } from '../../hooks/useExclusaoAdiada';
import { IconButton, useMediaQuery, useTheme } from '@mui/material';
import { Dica } from '../../components/ui/Dica';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import { PageHeader } from '../../components/ui/PageHeader';
import { SectionCard } from '../../components/ui/SectionCard';
import { AvisoErro } from '../../components/ui/AvisoErro';
import { FloatingAction } from '../../components/ui/FloatingAction';
import type { AcaoPrincipal } from '../../components/ui/acaoPrincipal';
import { useAvisosDoSistema } from '../../contexts/AvisosContext';
import { useToast } from '../../contexts/ToastContext';
import { agendaService } from '../../services/agenda';
import type { ItemAgenda } from '../../types/agenda';
import { andar, comConcluido, diasDaVisao, itensPorDia, visaoInicial, type Visao } from './calendario';
import {
  anoEMesDe,
  compromissoVazio,
  dataDoNovoCompromisso,
  mensagemDaExclusao,
  paraEditar,
  semOsOcultos,
} from './telaDaAgenda';
import { BarraDaAgenda } from './BarraDaAgenda';
import { CompromissoDialog, type Edicao } from './CompromissoDialog';
import { ConfiguracaoDialog } from './ConfiguracaoDialog';
import { FaixaDoGoogle } from './FaixaDoGoogle';
import { DetalhesItem } from './DetalhesItem';
import { VistasDaAgenda } from './VistasDaAgenda';
import { useAgora } from './useAgora';
import { useArrasteParaAndar } from './useArrasteParaAndar';
import { CorpoDaTela } from '../../components/ui/Coluna';
import { mensagemDoErro } from '../../utils/erros';

export function AgendaView() {
  const { hoje, minutosAgora } = useAgora();
  const theme = useTheme();
  const celular = useMediaQuery(theme.breakpoints.down('sm'), { noSsr: true });
  const [params, setParams] = useSearchParams();
  const visao = visaoInicial(params.get('visao'), celular);
  const mudarVisao = (v: Visao) =>
    setParams(
      (p) => {
        p.set('visao', v);
        return p;
      },
      { replace: true },
    );

  const [ref, setRef] = useState(hoje);
  const [itens, setItens] = useState<ItemAgenda[]>([]);
  const [erro, setErro] = useState<string | null>(null);
  const [aberto, setAberto] = useState<ItemAgenda | null>(null);
  const [edicao, setEdicao] = useState<Edicao | null>(null);
  const [configurando, setConfigurando] = useState(false);
  const [versaoDoGoogle, setVersaoDoGoogle] = useState(0);
  const [marcando, setMarcando] = useState(false);
  const { notify } = useToast();
  const { recarregar: recarregarAvisos } = useAvisosDoSistema();

  const dias = useMemo(() => diasDaVisao(visao, ref), [visao, ref]);
  const de = dias[0];
  const ate = dias[dias.length - 1];

  const ultimaBusca = useRef(0);
  const carregar = useCallback(() => {
    const busca = ++ultimaBusca.current;
    const vale = () => busca === ultimaBusca.current;
    setErro(null);
    agendaService
      .itens(de, ate)
      .then((r) => vale() && setItens(r))
      .catch((e: unknown) => vale() && setErro(mensagemDoErro(e)));
  }, [de, ate]);

  useEffect(carregar, [carregar]);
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
  const { ocultos, excluir } = useExclusaoAdiada({ apagar: agendaService.excluir, aoApagar: carregar });

  const porDia = useMemo(() => itensPorDia(semOsOcultos(itens, ocultos), dias), [itens, dias, ocultos]);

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
    // marca na hora; se a API falhar, a leitura de novo desfaz
    setItens((atual) => comConcluido(atual, i.chave, feito));
    try {
      await agendaService.concluir(i.compromissoId, feito);
    } catch (e) {
      notify(mensagemDoErro(e, 'Não foi possível marcar o compromisso.'), 'error');
    } finally {
      carregar();
      setMarcando(false);
    }
  }

  const pedirExclusao = (i: ItemAgenda) => {
    if (!i.compromissoId) return;
    setAberto(null);
    excluir(i.compromissoId, mensagemDaExclusao(i));
  };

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
        <div {...arraste}>
          <VistasDaAgenda
            visao={visao}
            dias={dias}
            ano={anoRef}
            mes={mesRef}
            hoje={hoje}
            minutosAgora={minutosAgora}
            porDia={porDia}
            aoAbrir={setAberto}
            aoVerDia={verDia}
          />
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
      <CompromissoDialog
        edicao={edicao}
        onFechar={() => setEdicao(null)}
        onSalvo={(data) => {
          setEdicao(null);
          setRef(data);
          carregar();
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
