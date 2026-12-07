import { useMemo, useState } from 'react';
import { Alert, Button, Checkbox, FormControlLabel, Link, Typography, Stack } from '@mui/material';
import { Dica } from '../../components/ui/Dica';
import { AvisoErro } from '../../components/ui/AvisoErro';
import AddIcon from '@mui/icons-material/Add';
import { PageHeader } from '../../components/ui/PageHeader';
import { SectionCard } from '../../components/ui/SectionCard';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Destaques, type Destaque } from '../../components/ui/Destaques';
import { FichaDeCampos } from '../../components/ui/FichaDeCampos';
import { FloatingAction } from '../../components/ui/FloatingAction';
import { GraficoDePrecos, type PontoDoGrafico } from '../../components/monitoramento/GraficoDePrecos';
import { MenuDoMonitorado } from '../../components/monitoramento/MenuDoMonitorado';
import { CartaoMonitorado, ListaDeMonitorados, ListaDePausados } from '../../components/monitoramento/Monitorados';
import { PeriodoEAtualizar } from '../../components/monitoramento/PeriodoEAtualizar';
import { ResumoDePrecos } from '../../components/monitoramento/ResumoDePrecos';
import { usePainelDoRobo } from '../../components/monitoramento/usePainelDoRobo';
import { useToast } from '../../contexts/ToastContext';

import { passagensService } from '../../services/passagens';
import type { AlertaPassagem, RotaPassagem, SeriePreco } from '../../types/passagens';
import { formatCurrency, formatDateBR, formatDateTimeBR } from '../../utils/format';
import { FormRota } from './FormRota';
import { CorpoDaTela } from '../../components/ui/Coluna';
import { DataTable, type DataColumn } from '../../components/ui/DataTable';

const DIAS_SEMANA = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'];

const brl = (v: number) => formatCurrency(v, true);
const dataCurta = (iso: string) => formatDateBR(iso).slice(0, 5);
const lista = (v: string[]) => v.join(', ');

const chaveSerie = (s: SeriePreco) => `${s.origem}-${s.destino} ${s.ida}${s.volta ? `→${s.volta}` : ''}`;
const rotuloSerie = (s: SeriePreco) =>
  `${s.origem}→${s.destino} ${dataCurta(s.ida)}${s.volta ? `–${dataCurta(s.volta)}` : ' só ida'}`;
const escalas = (n: number | null) => (n === null ? '—' : n === 0 ? 'direto' : `${n} escala${n > 1 ? 's' : ''}`);

function descreverDatas(r: RotaPassagem): string {
  if (r.datas.length > 0) {
    return r.datas
      .map((d) =>
        d.volta ? `ida ${formatDateBR(d.ida)}, volta ${formatDateBR(d.volta)}` : `${formatDateBR(d.ida)} (só ida)`,
      )
      .join(' · ');
  }
  const j = r.janela;
  if (!j) return '—';
  let t = `de ${formatDateBR(j.inicio)} a ${formatDateBR(j.fim)}`;
  if (j.passoDias && j.passoDias > 1) t += `, ida a cada ${j.passoDias} dias`;
  if (j.diasSemana?.length) t += `, só ${j.diasSemana.map((d) => DIAS_SEMANA[d]).join('/')}`;
  t += j.duracao ? `, viagem de ${j.duracao[0]} a ${j.duracao[1]} dias` : ' (só ida)';
  return t;
}

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

function descreverPassageiros(r: RotaPassagem): string {
  const partes = [plural(r.adultos, 'adulto', 'adultos')];
  if (r.criancas) partes.push(plural(r.criancas, 'criança', 'crianças'));
  if (r.bebesColo) partes.push(plural(r.bebesColo, 'bebê no colo', 'bebês no colo'));
  if (r.bebesAssento) partes.push(plural(r.bebesAssento, 'bebê c/ assento', 'bebês c/ assento'));
  return partes.join(', ');
}

function regraAlerta(r: RotaPassagem): string {
  const partes = [];
  if (r.precoAlvo) partes.push(`abaixo de ${brl(r.precoAlvo)}`);
  partes.push(`${r.quedaPct}% abaixo da média de 30 dias`);
  return `Alerta ${partes.join(' ou ')}`;
}

const fichaDaRota = (rota: RotaPassagem): [string, string][] => [
  ['Origem', lista(rota.origem)],
  ['Destino', lista(rota.destino)],
  ['Datas', descreverDatas(rota)],
  ['Tipo', rota.somenteIda ? 'Só ida' : 'Ida e volta'],
  ['Escalas', rota.maxEscalas === null ? 'qualquer' : rota.maxEscalas === 0 ? 'só direto' : `até ${rota.maxEscalas}`],
  ['Passageiros', descreverPassageiros(rota)],
  ['Preço-alvo', rota.precoAlvo ? brl(rota.precoAlvo) : '—'],
  ['Queda p/ alerta', `${rota.quedaPct}% abaixo da média`],
];

/** Uma linha por trecho; buscas da mesma rodada caem em segundos diferentes, então junta por minuto. */
function pontosDasSeries(series: SeriePreco[]): PontoDoGrafico[] {
  const porMomento = new Map<number, PontoDoGrafico>();
  for (const s of series) {
    const k = chaveSerie(s);
    for (const p of s.pontos) {
      const minuto = Math.floor(new Date(p.em).getTime() / 60_000) * 60_000;
      const linha = porMomento.get(minuto) ?? { t: minuto };
      linha[k] = p.preco;
      porMomento.set(minuto, linha);
    }
  }
  return [...porMomento.values()].sort((a, b) => a.t - b.t);
}

/** Trechos mostrados de início na tabela e no gráfico; o resto fica no "ver todos". */
const TRECHOS_VISIVEIS = 5;

const maisBaratos = (series: SeriePreco[]) => [...series].sort((a, b) => a.ultimo.preco - b.ultimo.preco);

function LinhaTrechoCelular({ s }: Readonly<{ s: SeriePreco }>) {
  return (
    <>
      <Stack direction="row" spacing={1} sx={{ justifyContent: 'space-between' }}>
        <Typography variant="body2" sx={{ fontWeight: 600 }}>
          {s.origem} → {s.destino}
        </Typography>
        <Link href={s.url} target="_blank" rel="noopener noreferrer" underline="hover" sx={{ fontWeight: 600 }}>
          {brl(s.ultimo.preco)}
        </Link>
      </Stack>
      <Typography variant="caption" color="text.secondary" component="div">
        {datas(s)} · {s.ultimo.cias} · {escalas(s.ultimo.escalas)}
      </Typography>
      <Typography variant="caption" color="text.secondary" component="div">
        menor {brl(s.minimo.preco)} · média {brl(s.media)}
      </Typography>
    </>
  );
}

const NOWRAP = { whiteSpace: 'nowrap' } as const;

const datas = (t: { ida: string; volta: string | null }) =>
  `${formatDateBR(t.ida)}${t.volta ? ` – ${formatDateBR(t.volta)}` : ' (só ida)'}`;

const COLUNAS_SERIES: DataColumn<SeriePreco>[] = [
  {
    id: 'trecho',
    header: 'Trecho',
    cellSx: { ...NOWRAP, fontWeight: 500 },
    render: (s) => `${s.origem} → ${s.destino}`,
  },
  { id: 'datas', header: 'Datas', cellSx: NOWRAP, render: datas },
  {
    id: 'agora',
    header: 'Agora',
    align: 'right',
    cellSx: { ...NOWRAP, fontWeight: 600 },
    render: (s) => brl(s.ultimo.preco),
  },
  {
    id: 'menor',
    header: 'Menor',
    align: 'right',
    cellSx: NOWRAP,
    render: (s) => (
      <Dica title={`em ${formatDateTimeBR(s.minimo.em)} (${s.minimo.cias})`}>
        <span>{brl(s.minimo.preco)}</span>
      </Dica>
    ),
  },
  { id: 'media', header: 'Média', align: 'right', cellSx: NOWRAP, render: (s) => brl(s.media) },
  { id: 'maior', header: 'Maior', align: 'right', cellSx: NOWRAP, render: (s) => brl(s.maximo) },
  {
    id: 'companhia',
    header: 'Companhia',
    cellSx: NOWRAP,
    render: (s) => `${s.ultimo.cias} · ${escalas(s.ultimo.escalas)}`,
  },
  { id: 'buscas', header: 'Buscas', align: 'right' },
  {
    id: 'ver',
    header: '',
    render: (s) => (
      <Link href={s.url} target="_blank" rel="noopener noreferrer" underline="hover">
        ver
      </Link>
    ),
  },
];

function TabelaSeries({ series }: Readonly<{ series: SeriePreco[] }>) {
  const [todos, setTodos] = useState(false);
  const ordenadas = maisBaratos(series);
  const visiveis = todos ? ordenadas : ordenadas.slice(0, TRECHOS_VISIVEIS);
  return (
    <Stack spacing={1}>
      <DataTable
        key={ordenadas.length}
        ariaLabel="Preços por trecho"
        columns={COLUNAS_SERIES}
        rows={visiveis}
        getRowKey={chaveSerie}
        renderMobileRow={(s) => <LinhaTrechoCelular s={s} />}
        dense
        rowsPerPageOptions={[]}
        defaultRowsPerPage={Math.max(ordenadas.length, 1)}
      />
      {ordenadas.length > TRECHOS_VISIVEIS && (
        <Button size="small" onClick={() => setTodos((v) => !v)} sx={{ alignSelf: 'flex-start' }}>
          {todos ? `Mostrar só os ${TRECHOS_VISIVEIS} mais baratos` : `Ver todos os ${ordenadas.length} trechos`}
        </Button>
      )}
    </Stack>
  );
}

/** Situação de uma rota para o resumo do topo, ou null quando não há nada a destacar. */
function destaqueRota(r: RotaPassagem, series: SeriePreco[]): Destaque | null {
  if (series.length === 0) return null;
  const agora = maisBaratos(series)[0].ultimo.preco;
  const alvo = `rota-${r.id}`;
  if (r.precoAlvo && agora <= r.precoAlvo)
    return { alvo, nome: r.nome, situacao: `no alvo: ${brl(agora)}`, tom: 'success' };
  const total = series.reduce((n, s) => n + s.buscas, 0);
  const media = total ? series.reduce((n, s) => n + s.media * s.buscas, 0) / total : 0;
  if (media && agora <= media * (1 - r.quedaPct / 100))
    return { alvo, nome: r.nome, situacao: `${Math.round((1 - agora / media) * 100)}% abaixo da média`, tom: 'info' };
  return null;
}

interface AcoesRota {
  onEditar: (r: RotaPassagem) => void;
  onPausar: (r: RotaPassagem) => void;
  onRemover: (r: RotaPassagem) => void;
}

function MenuRota({ rota, onEditar, onPausar, onRemover }: Readonly<{ rota: RotaPassagem } & AcoesRota>) {
  return (
    <MenuDoMonitorado
      rotulo={`Ações da rota ${rota.nome}`}
      ativo={rota.ativa}
      rotuloExcluir="Remover"
      onEditar={() => onEditar(rota)}
      onPausar={() => onPausar(rota)}
      onExcluir={() => onRemover(rota)}
    />
  );
}

function CartaoRota({
  rota,
  series,
  porDia,
  ...acoes
}: Readonly<{ rota: RotaPassagem; series: SeriePreco[]; porDia: boolean } & AcoesRota>) {
  const agora = series.length ? series.reduce((a, b) => (b.ultimo.preco < a.ultimo.preco ? b : a)) : null;
  const menor = series.length ? series.reduce((a, b) => (b.minimo.preco < a.minimo.preco ? b : a)) : null;
  const total = series.reduce((n, s) => n + s.buscas, 0);
  const media = total ? Math.round(series.reduce((n, s) => n + s.media * s.buscas, 0) / total) : null;
  const noGrafico = useMemo(() => maisBaratos(series).slice(0, TRECHOS_VISIVEIS), [series]);
  const pontos = useMemo(() => pontosDasSeries(noGrafico), [noGrafico]);
  const linhas = useMemo(() => noGrafico.map((s) => ({ chave: chaveSerie(s), rotulo: rotuloSerie(s) })), [noGrafico]);

  return (
    <CartaoMonitorado
      id={`rota-${rota.id}`}
      titulo={rota.nome}
      subtitulo={`${lista(rota.origem)} → ${lista(rota.destino)} · ${descreverDatas(rota)} · ${regraAlerta(rota)}`}
      menu={<MenuRota rota={rota} {...acoes} />}
      ficha={<FichaDeCampos itens={fichaDaRota(rota)} />}
      semBuscas={series.length === 0 ? 'Ainda sem buscas para esta rota.' : null}
    >
      <ResumoDePrecos
        formatar={brl}
        agora={{
          valor: agora?.ultimo.preco ?? null,
          rodape: agora ? `${agora.origem}→${agora.destino} · ${agora.ultimo.cias}` : undefined,
        }}
        menor={{
          valor: menor?.minimo.preco ?? null,
          rodape: menor ? `${menor.origem}→${menor.destino} em ${formatDateTimeBR(menor.minimo.em)}` : undefined,
        }}
        media={{ rotulo: 'Média das buscas', valor: media, rodape: `${total} busca${total === 1 ? '' : 's'}` }}
        alvo={rota.precoAlvo}
      />
      <GraficoDePrecos dados={pontos} linhas={linhas} alvo={rota.precoAlvo} porDia={porDia} formatar={brl} />
      <TabelaSeries series={series} />
    </CartaoMonitorado>
  );
}

const buscarPassagens = (dias: number) => passagensService.listar(dias);

const COLUNAS_ALERTAS: DataColumn<AlertaPassagem>[] = [
  { id: 'em', header: 'Quando', cellSx: NOWRAP, render: (a) => formatDateTimeBR(a.em) },
  { id: 'rota', header: 'Rota' },
  { id: 'trecho', header: 'Trecho', cellSx: NOWRAP, render: (a) => `${a.origem} → ${a.destino}` },
  {
    id: 'datas',
    header: 'Datas',
    cellSx: NOWRAP,
    render: datas,
  },
  { id: 'preco', header: 'Preço', align: 'right', cellSx: { fontWeight: 600 }, render: (a) => brl(a.preco) },
];

export function PassagensView() {
  const { dados, carregando, erro, periodo, setPeriodo, ler } = usePainelDoRobo(buscarPassagens);

  const ativas = dados?.rotas.filter((r) => r.ativa) ?? [];
  const desligadas = dados?.rotas.filter((r) => !r.ativa) ?? [];
  const seriesDa = (r: RotaPassagem) => dados?.historico.filter((s) => s.rota === r.nome) ?? [];

  // ---- cadastro de rotas ----
  const [form, setForm] = useState<{ aberto: boolean; rota: RotaPassagem | null }>({ aberto: false, rota: null });
  const [remover, setRemover] = useState<RotaPassagem | null>(null);
  const [apagarHistorico, setApagarHistorico] = useState(false);
  const [removendo, setRemovendo] = useState(false);
  const [erroRemover, setErroRemover] = useState<string | null>(null);
  const { notify } = useToast();
  const novaRota = () => setForm({ aberto: true, rota: null });

  const salvo = (msg: string) => {
    notify(msg);
    ler();
  };

  const pausar = (r: RotaPassagem) => {
    passagensService
      .atualizarRota(r.id, {
        nome: r.nome,
        ativa: !r.ativa,
        origem: r.origem,
        destino: r.destino,
        datas: r.janela ? null : r.datas,
        janela: r.janela,
        precoAlvo: r.precoAlvo,
        maxEscalas: r.maxEscalas,
        quedaPct: r.quedaPct,
        adultos: r.adultos,
        criancas: r.criancas ?? 0,
        bebesAssento: r.bebesAssento ?? 0,
        bebesColo: r.bebesColo ?? 0,
      })
      .then(() => salvo(r.ativa ? `"${r.nome}" pausada.` : `"${r.nome}" voltou a ser monitorada.`))
      .catch((e: Error) => notify(e.message, 'error'));
  };

  const confirmarRemocao = () => {
    if (!remover) return;
    setRemovendo(true);
    setErroRemover(null);
    passagensService
      .removerRota(remover.id, apagarHistorico)
      .then(() => {
        salvo(`"${remover.nome}" removida${apagarHistorico ? ' com o histórico' : ''}.`);
        setRemover(null);
      })
      .catch((e: Error) => setErroRemover(e.message))
      .finally(() => setRemovendo(false));
  };

  const acoes: AcoesRota = {
    onEditar: (r) => setForm({ aberto: true, rota: r }),
    onPausar: pausar,
    onRemover: (r) => {
      setApagarHistorico(false);
      setErroRemover(null);
      setRemover(r);
    },
  };

  const subtitulo = dados
    ? `Última atualização ${formatDateTimeBR(dados.geradoEm)} · busca a cada ${dados.intervaloHoras} h no Google Flights`
    : 'Histórico de preços do robô de passagens';

  return (
    <CorpoDaTela>
      <PageHeader
        section="Família"
        title="Passagens"
        subtitle={subtitulo}
        actions={<PeriodoEAtualizar periodo={periodo} onPeriodo={setPeriodo} onAtualizar={ler} />}
      />

      {erro && <AvisoErro mensagem={erro} tentar={ler} />}
      <Destaques itens={ativas.map((r) => destaqueRota(r, seriesDa(r))).filter((d): d is Destaque => d !== null)} />
      {dados?.desatualizado && (
        <Alert severity="warning">
          O robô de passagens não grava há mais de duas rodadas. Confira o container robo-passagens.
        </Alert>
      )}

      <ListaDeMonitorados
        carregando={carregando && !dados}
        vazio={Boolean(dados) && ativas.length === 0}
        mensagemVazio="Nenhuma rota sendo monitorada."
        rotuloNovo="Nova rota"
        onNovo={novaRota}
      >
        {ativas.map((r) => (
          <CartaoRota key={r.id} rota={r} series={seriesDa(r)} porDia={dados?.agrupamento === 'dia'} {...acoes} />
        ))}
      </ListaDeMonitorados>

      {dados && dados.alertas.length > 0 && (
        <SectionCard title="Alertas enviados" subtitle="Passagens baratas avisadas no Telegram">
          <DataTable
            columns={COLUNAS_ALERTAS}
            rows={dados.alertas}
            getRowKey={(a) => `${a.rota}|${a.origem}|${a.destino}|${a.ida}|${a.volta}`}
            ariaLabel="Alertas enviados"
            dense
            minWidth={560}
          />
        </SectionCard>
      )}

      <ListaDePausados
        titulo="Rotas pausadas"
        itens={desligadas.map((r) => ({
          id: r.id,
          nome: r.nome,
          detalhe:
            `${lista(r.origem)} → ${lista(r.destino)} · ${descreverDatas(r)}` +
            (r.precoAlvo ? ` · alvo ${brl(r.precoAlvo)}` : ''),
          menu: <MenuRota rota={r} {...acoes} />,
        }))}
      />

      <FormRota
        open={form.aberto}
        rota={form.rota}
        onClose={() => setForm({ aberto: false, rota: null })}
        onSalvo={() => salvo(form.rota ? `"${form.rota.nome}" salva.` : 'Rota criada. O robô já começa a buscar.')}
      />

      <ConfirmDialog
        open={remover !== null}
        title="Remover rota"
        description={
          <>
            O robô para de buscar <b>{remover?.nome}</b>. Para só parar por um tempo, use <i>Pausar</i>.
          </>
        }
        confirmLabel="Remover"
        destructive
        loading={removendo}
        error={erroRemover}
        onConfirm={confirmarRemocao}
        onClose={() => setRemover(null)}
      >
        <FormControlLabel
          sx={{ mt: 1.5 }}
          control={<Checkbox checked={apagarHistorico} onChange={(e) => setApagarHistorico(e.target.checked)} />}
          label="Apagar também o histórico de preços desta rota"
        />
      </ConfirmDialog>
      <FloatingAction label="Nova rota" icon={<AddIcon />} onClick={novaRota} />
    </CorpoDaTela>
  );
}
