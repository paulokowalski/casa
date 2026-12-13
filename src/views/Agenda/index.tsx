import { useCallback, useEffect, useMemo, useRef, useState, type TouchEvent as EventoToque } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAoVoltar } from '../../hooks/useAoVoltar';
import { useExclusaoAdiada } from '../../hooks/useExclusaoAdiada';
import {
  Button,
  IconButton,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { Dica } from '../../components/ui/Dica';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import ChevronLeftRoundedIcon from '@mui/icons-material/ChevronLeftRounded';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import { PageHeader } from '../../components/ui/PageHeader';
import { SectionCard } from '../../components/ui/SectionCard';
import { AvisoErro } from '../../components/ui/AvisoErro';
import { FloatingAction } from '../../components/ui/FloatingAction';
import { useToast } from '../../contexts/ToastContext';
import { agendaService } from '../../services/agenda';
import type { CompromissoInput, ItemAgenda } from '../../types/agenda';
import { todayISO } from '../../utils/format';
import {
  ROTULO_VISAO,
  VISOES,
  andar,
  comConcluido,
  dataLonga,
  diaMes,
  diasDaVisao,
  hora,
  itensPorDia,
  tituloDaVisao,
  visaoInicial,
  type Visao,
} from './calendario';
import { CompromissoDialog, type Edicao } from './CompromissoDialog';
import { ConfiguracaoDialog } from './ConfiguracaoDialog';
import { DetalhesItem } from './DetalhesItem';
import { VistaMes } from './VistaMes';
import { VistaSemana } from './VistaSemana';
import { VistaProgramacao } from './VistaProgramacao';
import { CorpoDaTela } from '../../components/ui/Coluna';

const vazio = (data: string): CompromissoInput => ({
  titulo: '',
  data,
  hora: null,
  local: null,
  observacao: null,
  alerta: 'NO_DIA',
  dataFim: null,
  repeticao: 'NAO',
  repetirAte: null,
});

const ARRASTE_MINIMO_PX = 60;
const ATUALIZAR_AGORA_MS = 60_000;

const minutosDe = (d: Date) => d.getHours() * 60 + d.getMinutes();

/** Hoje e os minutos de agora, atualizados a cada minuto (para a linha de "agora"). */
function useAgora() {
  const [agora, setAgora] = useState(() => new Date());
  useEffect(() => {
    const t = window.setInterval(() => setAgora(new Date()), ATUALIZAR_AGORA_MS);
    return () => window.clearInterval(t);
  }, []);
  return { hoje: todayISO(), minutosAgora: minutosDe(agora) };
}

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
  const [marcando, setMarcando] = useState(false);
  const { notify } = useToast();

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
      .catch((e: Error) => vale() && setErro(e.message));
  }, [de, ate]);

  useEffect(carregar, [carregar]);
  useAoVoltar(carregar);
  const { ocultos, excluir } = useExclusaoAdiada({ apagar: agendaService.excluir, aoApagar: carregar });

  const porDia = useMemo(
    () =>
      itensPorDia(
        itens.filter((i) => !(i.compromissoId && ocultos.has(i.compromissoId))),
        dias,
      ),
    [itens, dias, ocultos],
  );

  // o item aberto acompanha o recarregar (ex.: marcado como feito)
  const abertoAtual = aberto && (itens.find((i) => i.chave === aberto.chave) ?? aberto);

  const toque = useRef<{ x: number; y: number } | null>(null);
  const aoTocar = (e: EventoToque) => {
    const t = e.touches[0];
    toque.current = { x: t.clientX, y: t.clientY };
  };
  /** Arrastar para o lado troca de período (só um gesto horizontal claro, para não brigar com a rolagem). */
  const aoSoltar = (e: EventoToque) => {
    const inicio = toque.current;
    toque.current = null;
    if (!inicio) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - inicio.x;
    const dy = t.clientY - inicio.y;
    if (Math.abs(dx) >= ARRASTE_MINIMO_PX && Math.abs(dx) > 2 * Math.abs(dy))
      setRef((r) => andar(visao, r, dx < 0 ? 1 : -1));
  };

  const verDia = (d: string) => {
    setRef(d);
    mudarVisao('programacao');
  };

  async function editar(i: ItemAgenda) {
    if (!i.compromissoId) return;
    try {
      const c = await agendaService.compromisso(i.compromissoId);
      setAberto(null);
      setEdicao({
        id: i.compromissoId,
        dados: {
          titulo: c.titulo,
          data: c.data,
          hora: hora(c.hora),
          local: c.local,
          observacao: c.detalhe,
          alerta: c.alerta ?? 'NO_DIA',
          dataFim: c.dataFim,
          repeticao: c.repeticao ?? 'NAO',
          repetirAte: c.repetirAte ?? null,
        },
      });
    } catch (e) {
      notify((e as Error).message, 'error');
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
      notify((e as Error).message, 'error');
    } finally {
      carregar();
      setMarcando(false);
    }
  }

  const pedirExclusao = (i: ItemAgenda) => {
    if (!i.compromissoId) return;
    setAberto(null);
    excluir(i.compromissoId, `"${i.titulo}"${quandoExcluir(i)} excluído.`);
  };

  const [anoRef, mesRef] = ref.split('-').map(Number);

  return (
    <CorpoDaTela>
      <PageHeader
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

      <SectionCard>
        <Stack
          direction="row"
          useFlexGap
          sx={{ alignItems: 'center', gap: { xs: 0.5, sm: 1 }, flexWrap: 'wrap', mb: 1.5 }}
        >
          <Button variant="outlined" size="small" onClick={() => setRef(hoje)}>
            Hoje
          </Button>
          <Stack direction="row">
            <IconButton aria-label="Anterior" onClick={() => setRef((r) => andar(visao, r, -1))}>
              <ChevronLeftRoundedIcon />
            </IconButton>
            <IconButton aria-label="Próximo" onClick={() => setRef((r) => andar(visao, r, 1))}>
              <ChevronRightRoundedIcon />
            </IconButton>
          </Stack>
          <Typography component="h2" variant="h6" sx={{ fontWeight: 700, mr: 'auto' }}>
            {tituloDaVisao(visao, ref)}
          </Typography>
          <ToggleButtonGroup
            exclusive
            size="small"
            value={visao}
            onChange={(_e, v: Visao | null) => v && mudarVisao(v)}
            aria-label="Visão da agenda"
          >
            {VISOES.map((v) => (
              <ToggleButton key={v} value={v} sx={{ px: { xs: 1, sm: 1.75 }, textTransform: 'none' }}>
                {ROTULO_VISAO[v]}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>
        </Stack>
        {erro && <AvisoErro mensagem={erro} tentar={carregar} />}
        <div onTouchStart={aoTocar} onTouchEnd={aoSoltar}>
          {visao === 'mes' && (
            <VistaMes
              dias={dias}
              mes={mesRef - 1}
              ano={anoRef}
              hoje={hoje}
              porDia={porDia}
              aoAbrir={setAberto}
              aoVerDia={verDia}
            />
          )}
          {visao === 'semana' && (
            <VistaSemana
              dias={dias}
              hoje={hoje}
              minutosAgora={minutosAgora}
              porDia={porDia}
              aoAbrir={setAberto}
              aoVerDia={verDia}
            />
          )}
          {visao === 'programacao' && (
            <VistaProgramacao dias={dias} hoje={hoje} minutosAgora={minutosAgora} porDia={porDia} aoAbrir={setAberto} />
          )}
        </div>
      </SectionCard>

      <FloatingAction
        label="Marcar"
        icon={<AddRoundedIcon />}
        onClick={() => setEdicao({ id: null, dados: vazio(ref < hoje ? hoje : ref) })}
      />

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
        onFechar={() => setConfigurando(false)}
        onSalva={() => {
          setConfigurando(false);
          carregar();
        }}
      />
    </CorpoDaTela>
  );
}

function quandoExcluir(i: ItemAgenda): string {
  if (i.repeticao && i.repeticao !== 'NAO') return ' (todas as datas)';
  return i.dataFim ? ` de ${diaMes(i.data)} a ${diaMes(i.dataFim)}` : ` de ${dataLonga(i.data)}`;
}
