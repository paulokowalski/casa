import { useCallback, useEffect, useMemo, useRef, useState, type TouchEvent as EventoToque } from 'react';
import { useAoVoltar } from '../../hooks/useAoVoltar';
import { useExclusaoAdiada } from '../../hooks/useExclusaoAdiada';
import { Link as RouterLink } from 'react-router-dom';
import { Box, Button, Checkbox, IconButton, Link, Stack, Tooltip, Typography, useMediaQuery } from '@mui/material';
import { palette } from '../../styles/tokens';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import ChevronLeftRoundedIcon from '@mui/icons-material/ChevronLeftRounded';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import { PageHeader } from '../../components/ui/PageHeader';
import { SectionCard } from '../../components/ui/SectionCard';
import { AvisoErro } from '../../components/ui/AvisoErro';
import { useToast } from '../../contexts/ToastContext';
import { agendaService } from '../../services/agenda';
import type { CompromissoInput, ItemAgenda, TipoItemAgenda } from '../../types/agenda';
import { MONTHS_PT, formatCurrency, todayISO } from '../../utils/format';
import {
  COR_TIPO,
  ehExterno,
  DIAS_SEMANA,
  ROTULO_ALERTA,
  ROTULO_TIPO,
  dataLonga,
  diaMes,
  diasDoPeriodo,
  diasEntre,
  grade,
  hora,
  quando,
} from './calendario';
import { CompromissoDialog, type Edicao } from './CompromissoDialog';
import { ConfiguracaoDialog } from './ConfiguracaoDialog';
import { CorpoDaTela } from '../../components/ui/Coluna';
import { Grade } from '../../components/ui/Grade';

const SOBRE_COR = palette.sidebar.bg;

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

const ROTULO_REPETICAO = { SEMANAL: 'toda semana', MENSAL: 'todo mês', ANUAL: 'todo ano' } as const;

export function AgendaView() {
  const hoje = todayISO();
  const [mes, setMes] = useState(() => {
    const [a, m] = hoje.split('-').map(Number);
    return { ano: a, mes: m - 1 };
  });
  const [dia, setDia] = useState(hoje);
  const [itens, setItens] = useState<ItemAgenda[]>([]);
  const [erro, setErro] = useState<string | null>(null);
  const [edicao, setEdicao] = useState<Edicao | null>(null);
  const [configurando, setConfigurando] = useState(false);
  const [marcando, setMarcando] = useState<string | null>(null);
  const { notify } = useToast();

  const dias = useMemo(() => grade(mes.ano, mes.mes), [mes]);

  const ultimaBusca = useRef(0);
  const carregar = useCallback(() => {
    const busca = ++ultimaBusca.current;
    const vale = () => busca === ultimaBusca.current;
    setErro(null);
    agendaService
      .itens(dias[0], dias[dias.length - 1])
      .then((r) => vale() && setItens(r))
      .catch((e: Error) => vale() && setErro(e.message));
  }, [dias]);

  useEffect(carregar, [carregar]);
  useAoVoltar(carregar);
  const { ocultos, excluir } = useExclusaoAdiada({ apagar: agendaService.excluir, aoApagar: carregar });

  const porDia = useMemo(() => {
    const m = new Map<string, ItemAgenda[]>();
    const primeiro = dias[0];
    const ultimo = dias[dias.length - 1];
    for (const i of itens) {
      if (i.compromissoId && ocultos.has(i.compromissoId)) continue;
      const de = i.data < primeiro ? primeiro : i.data;
      const fim = i.dataFim ?? i.data;
      const ate = fim > ultimo ? ultimo : fim;
      for (const d of diasDoPeriodo(de, ate)) m.set(d, [...(m.get(d) ?? []), i]);
    }
    return m;
  }, [itens, dias, ocultos]);
  const doDia = porDia.get(dia) ?? [];

  const toqueX = useRef<{ x: number; y: number } | null>(null);
  const aoTocar = (e: EventoToque) => {
    const t = e.touches[0];
    toqueX.current = { x: t.clientX, y: t.clientY };
  };
  /** Arrastar o calendário para o lado troca de mês (só um gesto horizontal claro, para não brigar com a rolagem). */
  const aoSoltar = (e: EventoToque) => {
    const inicio = toqueX.current;
    toqueX.current = null;
    if (!inicio) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - inicio.x;
    const dy = t.clientY - inicio.y;
    if (Math.abs(dx) >= ARRASTE_MINIMO_PX && Math.abs(dx) > 2 * Math.abs(dy)) mudarMes(dx < 0 ? 1 : -1);
  };

  function mudarMes(delta: number) {
    setMes(({ ano, mes: m }) => {
      const d = new Date(ano, m + delta, 1);
      return { ano: d.getFullYear(), mes: d.getMonth() };
    });
  }

  function irPara(data: string) {
    const [a, m] = data.split('-').map(Number);
    setMes({ ano: a, mes: m - 1 });
    setDia(data);
  }

  async function editar(i: ItemAgenda) {
    if (!i.compromissoId) return;
    try {
      const c = await agendaService.compromisso(i.compromissoId);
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
    setMarcando(i.compromissoId);
    try {
      await agendaService.concluir(i.compromissoId, feito);
      carregar();
    } catch (e) {
      notify((e as Error).message, 'error');
    } finally {
      setMarcando(null);
    }
  }

  const pedirExclusao = (i: ItemAgenda) => {
    if (i.compromissoId) excluir(i.compromissoId, `"${i.titulo}"${quandoExcluir(i)} excluído.`);
  };

  return (
    <CorpoDaTela>
      <PageHeader
        section="Família"
        title="Agenda"
        subtitle="Seus compromissos, contas, fatura e as datas das crianças"
        actions={
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <Tooltip title="Alertas no Telegram">
              <IconButton aria-label="Configurar a agenda" onClick={() => setConfigurando(true)}>
                <SettingsOutlinedIcon />
              </IconButton>
            </Tooltip>
            <Button
              variant="contained"
              startIcon={<AddRoundedIcon />}
              onClick={() => setEdicao({ id: null, dados: vazio(dia < hoje ? hoje : dia) })}
            >
              Marcar
            </Button>
          </Stack>
        }
      />

      <SectionCard>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 1.5 }}>
          <IconButton aria-label="Mês anterior" onClick={() => mudarMes(-1)}>
            <ChevronLeftRoundedIcon />
          </IconButton>
          <Typography component="h2" variant="h6" sx={{ flex: 1, textAlign: 'center', fontWeight: 700 }}>
            {MONTHS_PT[mes.mes]} {mes.ano}
          </Typography>
          <IconButton aria-label="Próximo mês" onClick={() => mudarMes(1)}>
            <ChevronRightRoundedIcon />
          </IconButton>
          <Button size="small" onClick={() => irPara(hoje)}>
            Hoje
          </Button>
        </Stack>
        {erro && <AvisoErro mensagem={erro} tentar={carregar} />}
        <Grade
          role="grid"
          aria-label={`Calendário de ${MONTHS_PT[mes.mes]} de ${mes.ano}`}
          onTouchStart={aoTocar}
          onTouchEnd={aoSoltar}
          colunas={7}
          sx={{ gap: 0.5 }}
        >
          {DIAS_SEMANA.map((d) => (
            <Typography
              key={d}
              variant="caption"
              color="text.secondary"
              sx={{ textAlign: 'center', fontWeight: 700, textTransform: 'uppercase' }}
            >
              {d}
            </Typography>
          ))}
          {dias.map((d) => {
            const doD = porDia.get(d) ?? [];
            const foraDoMes = Number(d.slice(5, 7)) - 1 !== mes.mes;
            const escolhido = d === dia;
            return (
              <Stack
                key={d}
                component="button"
                type="button"
                role="gridcell"
                aria-selected={escolhido}
                aria-label={`${dataLonga(d)}${doD.length ? `: ${doD.map((c) => c.titulo).join(', ')}` : ''}`}
                onClick={() => setDia(d)}
                spacing={0.25}
                sx={{
                  minHeight: { xs: 48, sm: 84 },
                  p: 0.5,
                  border: 2,
                  borderColor: escolhido ? 'primary.main' : 'transparent',
                  borderRadius: 1.5,
                  bgcolor: d === hoje ? 'action.selected' : 'action.hover',
                  color: foraDoMes ? 'text.disabled' : 'text.primary',
                  opacity: foraDoMes ? 0.6 : 1,
                  font: 'inherit',
                  textAlign: 'left',
                  cursor: 'pointer',
                  overflow: 'hidden',
                  '&:focus-visible': { outline: '3px solid', outlineColor: 'primary.main', outlineOffset: 2 },
                }}
              >
                <Typography component="span" sx={{ fontWeight: 700, fontSize: '0.85rem' }}>
                  {Number(d.slice(8))}
                </Typography>
                <Box sx={{ display: { xs: 'flex', sm: 'none' }, gap: 0.25, flexWrap: 'wrap' }}>
                  {doD.map((c) => (
                    <Box
                      key={c.chave}
                      sx={{
                        width: 7,
                        height: 7,
                        borderRadius: '50%',
                        bgcolor: COR_TIPO[c.tipo],
                        opacity: c.concluido ? 0.4 : 1,
                      }}
                    />
                  ))}
                </Box>
                <Box sx={{ display: { xs: 'none', sm: 'grid' }, gap: 0.25 }}>
                  {doD.slice(0, 3).map((c) => (
                    <Typography
                      key={c.chave}
                      component="span"
                      noWrap
                      sx={{
                        fontSize: '0.7rem',
                        fontWeight: 600,
                        px: 0.5,
                        borderRadius: 0.75,
                        bgcolor: COR_TIPO[c.tipo],
                        color: SOBRE_COR,
                        opacity: c.concluido ? 0.5 : 1,
                        textDecoration: c.concluido ? 'line-through' : 'none',
                      }}
                    >
                      {hora(c.hora) ? `${hora(c.hora)} ` : ''}
                      {c.titulo}
                    </Typography>
                  ))}
                  {doD.length > 3 && (
                    <Typography component="span" color="text.secondary" sx={{ fontSize: '0.7rem' }}>
                      +{doD.length - 3}
                    </Typography>
                  )}
                </Box>
              </Stack>
            );
          })}
        </Grade>
        <Stack direction="row" spacing={2} useFlexGap sx={{ mt: 1.5, flexWrap: 'wrap' }}>
          {(Object.keys(COR_TIPO) as TipoItemAgenda[]).map((t) => (
            <Stack key={t} direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
              <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: COR_TIPO[t] }} />
              <Typography variant="caption" color="text.secondary">
                {ROTULO_TIPO[t]}
              </Typography>
            </Stack>
          ))}
        </Stack>
      </SectionCard>

      <SectionCard title={dataLonga(dia)}>
        {doDia.length === 0 && (
          <Typography variant="body2" color="text.secondary">
            Nada neste dia.
          </Typography>
        )}
        <Stack spacing={1.5}>
          {doDia.map((i) => (
            <LinhaDoDia
              key={i.chave}
              item={i}
              hoje={hoje}
              ocupado={marcando !== null}
              aoMarcar={(feito) => marcar(i, feito)}
              aoEditar={() => editar(i)}
              aoExcluir={() => pedirExclusao(i)}
            />
          ))}
        </Stack>
      </SectionCard>

      <CompromissoDialog
        edicao={edicao}
        onFechar={() => setEdicao(null)}
        onSalvo={(data) => {
          setEdicao(null);
          irPara(data);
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

function LinhaDoDia({
  item: i,
  hoje,
  ocupado,
  aoMarcar,
  aoEditar,
  aoExcluir,
}: Readonly<{
  item: ItemAgenda;
  hoje: string;
  ocupado: boolean;
  aoMarcar: (feito: boolean) => void;
  aoEditar: () => void;
  aoExcluir: () => void;
}>) {
  const emAndamento = i.dataFim !== null && i.data <= hoje && hoje <= i.dataFim;
  let situacao = quando(diasEntre(hoje, i.data));
  if (i.concluido) situacao = i.tipo === 'CONTA' || i.tipo === 'FATURA' ? 'paga' : 'feito';
  else if (emAndamento) situacao = 'em andamento';
  else if (i.dataFim !== null && i.dataFim < hoje) situacao = `terminou ${quando(diasEntre(hoje, i.dataFim))}`;
  const periodo = i.dataFim
    ? `${diaMes(i.data)} a ${diaMes(i.dataFim)} (${diasEntre(i.data, i.dataFim) + 1} dias)`
    : null;
  const detalhes = [
    ROTULO_TIPO[i.tipo],
    periodo,
    i.valor !== null ? formatCurrency(i.valor) : null,
    i.local,
    i.detalhe,
    i.alerta && i.alerta !== 'NENHUM' ? `alerta: ${ROTULO_ALERTA[i.alerta].toLowerCase()}` : null,
    i.repeticao && i.repeticao !== 'NAO' ? ROTULO_REPETICAO[i.repeticao] : null,
    situacao,
  ].filter(Boolean);
  const proprio = i.compromissoId !== null;
  const comMouse = useMediaQuery('(hover: hover)');
  const soComMouse = { disableTouchListener: true, disableHoverListener: !comMouse, disableFocusListener: !comMouse };
  const repete = !!i.repeticao && i.repeticao !== 'NAO';
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: 'auto 6px minmax(0, 1fr) auto', gap: 1.25, alignItems: 'start' }}>
      {proprio && !repete ? (
        <Checkbox
          size="small"
          checked={i.concluido}
          disabled={ocupado}
          onChange={(e) => aoMarcar(e.target.checked)}
          slotProps={{ input: { 'aria-label': `${i.titulo}: feito` } }}
          sx={{ p: 0.5 }}
        />
      ) : (
        <Box sx={{ width: 30 }} />
      )}
      <Box sx={{ alignSelf: 'stretch', borderRadius: 3, bgcolor: COR_TIPO[i.tipo] }} />
      <Box sx={{ minWidth: 0 }}>
        <Typography
          sx={{
            fontWeight: 600,
            textDecoration: i.concluido ? 'line-through' : 'none',
            color: i.concluido ? 'text.secondary' : 'text.primary',
          }}
        >
          {hora(i.hora) ? `${hora(i.hora)} · ` : ''}
          {i.titulo}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {detalhes.join(' · ')}
        </Typography>
        {!proprio &&
          (ehExterno(i.link) ? (
            <Link href={i.link} target="_blank" rel="noopener noreferrer" variant="body2">
              Abrir no Google
            </Link>
          ) : (
            <Link component={RouterLink} to={i.link} variant="body2">
              Abrir
            </Link>
          ))}
      </Box>
      {proprio && (
        <Stack direction="row">
          <Tooltip title="Editar" {...soComMouse}>
            <IconButton aria-label={`Editar ${i.titulo}`} onClick={aoEditar}>
              <EditOutlinedIcon />
            </IconButton>
          </Tooltip>
          <Tooltip title="Excluir" {...soComMouse}>
            <IconButton aria-label={`Excluir ${i.titulo}`} onClick={aoExcluir}>
              <DeleteOutlineRoundedIcon />
            </IconButton>
          </Tooltip>
        </Stack>
      )}
    </Box>
  );
}
