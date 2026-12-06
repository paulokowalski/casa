import { useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Link,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
  Stack,
} from '@mui/material';
import { AvisoErro } from '../../components/ui/AvisoErro';
import AddIcon from '@mui/icons-material/Add';
import { PageHeader } from '../../components/ui/PageHeader';
import { SectionCard } from '../../components/ui/SectionCard';
import { StatusPill } from '../../components/ui/StatusPill';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Destaques, type Destaque } from '../../components/ui/Destaques';
import { FichaDeCampos } from '../../components/ui/FichaDeCampos';
import { FloatingAction } from '../../components/ui/FloatingAction';
import { GraficoDePrecos } from '../../components/monitoramento/GraficoDePrecos';
import { MenuDoMonitorado } from '../../components/monitoramento/MenuDoMonitorado';
import { CartaoMonitorado, ListaDeMonitorados, ListaDePausados } from '../../components/monitoramento/Monitorados';
import { PeriodoEAtualizar } from '../../components/monitoramento/PeriodoEAtualizar';
import { ResumoDePrecos } from '../../components/monitoramento/ResumoDePrecos';
import { usePainelDoRobo } from '../../components/monitoramento/usePainelDoRobo';
import { useToast } from '../../contexts/ToastContext';

import { precosService } from '../../services/precos';
import type { OfertaPreco, ProdutoInput, ProdutoMonitorado } from '../../types/precos';
import { formatCurrency, formatDateTimeBR } from '../../utils/format';
import { FormProduto } from './FormProduto';
import { CorpoDaTela } from '../../components/ui/Coluna';

const brl = (v: number) => formatCurrency(v, Number.isInteger(v));

function regraAlerta(p: ProdutoMonitorado): string {
  const partes = [];
  if (p.precoAlvo) partes.push(`chegar a ${brl(p.precoAlvo)}`);
  partes.push(`ficar ${p.quedaPct}% abaixo da média`);
  return `Avisa ao ${partes.join(' ou ')}`;
}

function paraInput(p: ProdutoMonitorado, ativo: boolean): ProdutoInput {
  return {
    nome: p.nome,
    ativo,
    termoBusca: p.termoBusca,
    deveConter: p.deveConter,
    naoConter: p.naoConter,
    precoAlvo: p.precoAlvo,
    precoMinimo: p.precoMinimo,
    quedaPct: p.quedaPct,
  };
}

/** Situação de um produto para o resumo do topo, ou null quando não há nada a destacar. */
function destaqueProduto(p: ProdutoMonitorado): Destaque | null {
  const r = p.resumo;
  if (!r) return null;
  const alvo = `produto-${p.id}`;
  const agora = r.ultimo.preco;
  if (p.precoAlvo && agora <= p.precoAlvo)
    return { alvo, nome: p.nome, situacao: `no alvo: ${brl(agora)}`, tom: 'success' };
  if (r.media30Dias && agora <= r.media30Dias * (1 - p.quedaPct / 100))
    return {
      alvo,
      nome: p.nome,
      situacao: `${Math.round((1 - agora / r.media30Dias) * 100)}% abaixo da média`,
      tom: 'info',
    };
  return null;
}

/** Melhor oferta de cada fonte na última busca; a primeira (mais barata) é a que vale para o preço atual. */
function OfertasPorFonte({ ofertas }: Readonly<{ ofertas: OfertaPreco[] }>) {
  return (
    <Box>
      <Typography variant="subtitle2" sx={{ mb: 1 }}>
        Última busca em cada fonte
      </Typography>
      <TableContainer>
        <Table size="small" aria-label="Melhor oferta de cada fonte na última busca">
          <TableHead>
            <TableRow>
              <TableCell>Fonte</TableCell>
              <TableCell>Loja</TableCell>
              <TableCell align="right">Preço</TableCell>
              <TableCell sx={{ display: { xs: 'none', md: 'table-cell' } }}>Anúncio</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {ofertas.map((o, i) => (
              <TableRow key={o.fonte}>
                <TableCell>
                  <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                    {o.fonte}
                    {i === 0 && ofertas.length > 1 && <StatusPill tone="success">Mais barato</StatusPill>}
                  </Stack>
                </TableCell>
                <TableCell>{o.loja ?? '—'}</TableCell>
                <TableCell align="right" sx={{ fontWeight: i === 0 ? 700 : 500, whiteSpace: 'nowrap' }}>
                  {o.url ? (
                    <Link href={o.url} target="_blank" rel="noopener noreferrer" underline="hover">
                      {brl(o.preco)}
                    </Link>
                  ) : (
                    brl(o.preco)
                  )}
                </TableCell>
                <TableCell
                  sx={{ display: { xs: 'none', md: 'table-cell' }, color: 'text.secondary', overflowWrap: 'anywhere' }}
                >
                  {o.titulo ?? '—'}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}

interface AcoesProduto {
  onEditar: (p: ProdutoMonitorado) => void;
  onPausar: (p: ProdutoMonitorado) => void;
  onExcluir: (p: ProdutoMonitorado) => void;
}

function MenuProduto({
  produto,
  onEditar,
  onPausar,
  onExcluir,
}: Readonly<{ produto: ProdutoMonitorado } & AcoesProduto>) {
  return (
    <MenuDoMonitorado
      rotulo={`Ações do produto ${produto.nome}`}
      ativo={produto.ativo}
      onEditar={() => onEditar(produto)}
      onPausar={() => onPausar(produto)}
      onExcluir={() => onExcluir(produto)}
    />
  );
}

const fichaDoProduto = (p: ProdutoMonitorado): [string, string][] => [
  ['Pesquisa', p.termoBusca],
  ['Precisa ter', p.deveConter.join(', ') || 'qualquer anúncio'],
  ['Não pode ter', p.naoConter.join(', ') || '—'],
  ['Ignora abaixo de', p.precoMinimo ? brl(p.precoMinimo) : '—'],
];

const LINHA_PRECO = [{ chave: 'preco', rotulo: 'Preço' }];

function CartaoProduto({
  produto,
  porDia,
  ...acoes
}: Readonly<{ produto: ProdutoMonitorado; porDia: boolean } & AcoesProduto>) {
  const r = produto.resumo;
  const variacaoMedia = r?.media30Dias ? (r.ultimo.preco / r.media30Dias - 1) * 100 : null;
  const pontos = useMemo(
    () => produto.pontos.map((p) => ({ t: new Date(p.em).getTime(), preco: p.preco, loja: p.loja })),
    [produto.pontos],
  );

  return (
    <CartaoMonitorado
      id={`produto-${produto.id}`}
      titulo={produto.nome}
      subtitulo={regraAlerta(produto)}
      menu={<MenuProduto produto={produto} {...acoes} />}
      ficha={<FichaDeCampos itens={fichaDoProduto(produto)} />}
      semBuscas={r ? null : 'Ainda sem buscas: o robô confere os produtos novos a cada minuto.'}
    >
      {r && (
        <>
          <ResumoDePrecos
            formatar={brl}
            agora={{
              valor: r.ultimo.preco,
              rodape: `${r.ultimo.loja ?? '?'} (${r.ultimo.fonte}) · ${formatDateTimeBR(r.ultimo.em)}`,
            }}
            menor={{ valor: r.minimo.preco, rodape: `${r.minimo.loja ?? '?'} em ${formatDateTimeBR(r.minimo.em)}` }}
            media={{
              rotulo: 'Média 30 dias',
              valor: r.media30Dias,
              rodape:
                variacaoMedia === null
                  ? `${r.buscas} busca${r.buscas === 1 ? '' : 's'}`
                  : `agora ${variacaoMedia > 0 ? '+' : ''}${variacaoMedia.toFixed(1).replace('.', ',')}% · ${r.buscas} buscas`,
            }}
            alvo={produto.precoAlvo}
          />
          <GraficoDePrecos
            dados={pontos}
            linhas={LINHA_PRECO}
            alvo={produto.precoAlvo}
            porDia={porDia}
            formatar={brl}
            larguraEixo={80}
            nomeNaDica={(_l, ponto) => (typeof ponto?.loja === 'string' ? ponto.loja : 'Preço')}
          />
          {r.fontes?.length > 0 ? (
            <OfertasPorFonte ofertas={r.fontes} />
          ) : (
            r.ultimo.url && (
              <Typography variant="body2">
                {r.ultimo.titulo && (
                  <Box component="span" sx={{ color: 'text.secondary' }}>
                    {r.ultimo.titulo} ·{' '}
                  </Box>
                )}
                <Link href={r.ultimo.url} target="_blank" rel="noopener noreferrer" underline="hover">
                  Abrir a melhor oferta
                </Link>
              </Typography>
            )
          )}
        </>
      )}
    </CartaoMonitorado>
  );
}

const buscarPainel = (dias: number) => precosService.painel(dias);

export function PrecosView() {
  const { dados, carregando, erro, periodo, setPeriodo, ler } = usePainelDoRobo(buscarPainel);

  const ativos = dados?.produtos.filter((p) => p.ativo) ?? [];
  const pausados = dados?.produtos.filter((p) => !p.ativo) ?? [];

  const [form, setForm] = useState<{ aberto: boolean; produto: ProdutoMonitorado | null }>({
    aberto: false,
    produto: null,
  });
  const [excluir, setExcluir] = useState<ProdutoMonitorado | null>(null);
  const [excluindo, setExcluindo] = useState(false);
  const [erroExcluir, setErroExcluir] = useState<string | null>(null);
  const { notify } = useToast();

  const salvo = (msg: string) => {
    notify(msg);
    ler();
  };

  const pausar = (p: ProdutoMonitorado) => {
    precosService
      .atualizar(p.id, paraInput(p, !p.ativo))
      .then(() => salvo(p.ativo ? `"${p.nome}" pausado.` : `"${p.nome}" voltou a ser monitorado.`))
      .catch((e: Error) => notify(e.message, 'error'));
  };

  const confirmarExclusao = () => {
    if (!excluir) return;
    setExcluindo(true);
    setErroExcluir(null);
    precosService
      .remover(excluir.id)
      .then(() => {
        salvo(`"${excluir.nome}" excluído com o histórico.`);
        setExcluir(null);
      })
      .catch((e: Error) => setErroExcluir(e.message))
      .finally(() => setExcluindo(false));
  };

  const acoes: AcoesProduto = {
    onEditar: (p) => setForm({ aberto: true, produto: p }),
    onPausar: pausar,
    onExcluir: (p) => {
      setErroExcluir(null);
      setExcluir(p);
    },
  };

  const novo = () => setForm({ aberto: true, produto: null });

  const subtitulo = dados?.geradoEm
    ? `Última busca ${formatDateTimeBR(dados.geradoEm)} · a cada ${dados.intervaloHoras ?? '?'} h no Buscapé, na KaBuM! e na Eneba`
    : 'Histórico de preços do robô de preços';

  return (
    <CorpoDaTela>
      <PageHeader
        section="Família"
        title="Preços"
        subtitle={subtitulo}
        actions={<PeriodoEAtualizar periodo={periodo} onPeriodo={setPeriodo} onAtualizar={ler} />}
      />

      {erro && <AvisoErro mensagem={erro} tentar={ler} />}
      <Destaques itens={ativos.map(destaqueProduto).filter((d): d is Destaque => d !== null)} />
      {dados?.desatualizado && (
        <Alert severity="warning">
          {dados.geradoEm
            ? 'O robô de preços não grava há mais de duas rodadas. Confira o container robo-precos.'
            : 'O robô de preços ainda não gravou nenhuma busca. Confira o container robo-precos.'}
        </Alert>
      )}

      <ListaDeMonitorados
        carregando={carregando && !dados}
        vazio={Boolean(dados) && ativos.length === 0}
        mensagemVazio="Nenhum produto sendo monitorado."
        rotuloNovo="Novo produto"
        onNovo={novo}
      >
        {ativos.map((p) => (
          <CartaoProduto key={p.id} produto={p} porDia={dados?.agrupamento === 'dia'} {...acoes} />
        ))}
      </ListaDeMonitorados>

      {dados && dados.alertas.length > 0 && (
        <SectionCard title="Alertas enviados" subtitle="Preços bons avisados no Telegram">
          <TableContainer sx={{ overflowX: 'auto' }}>
            <Table size="small" aria-label="Alertas enviados">
              <TableHead>
                <TableRow>
                  <TableCell>Quando</TableCell>
                  <TableCell>Produto</TableCell>
                  <TableCell align="right">Preço</TableCell>
                  <TableCell>Loja</TableCell>
                  <TableCell>Motivo</TableCell>
                  <TableCell />
                </TableRow>
              </TableHead>
              <TableBody>
                {dados.alertas.map((a) => (
                  <TableRow key={`${a.produtoId}|${a.em}`}>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>{formatDateTimeBR(a.em)}</TableCell>
                    <TableCell>{a.produto}</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 600, whiteSpace: 'nowrap' }}>
                      {brl(a.preco)}
                    </TableCell>
                    <TableCell>{a.loja ?? '—'}</TableCell>
                    <TableCell sx={{ minWidth: 200 }}>{a.motivos}</TableCell>
                    <TableCell>
                      {a.url && (
                        <Link href={a.url} target="_blank" rel="noopener noreferrer" underline="hover">
                          ver
                        </Link>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </SectionCard>
      )}

      <ListaDePausados
        titulo="Produtos pausados"
        itens={pausados.map((p) => ({
          id: p.id,
          nome: p.nome,
          detalhe:
            (p.resumo ? `último ${brl(p.resumo.ultimo.preco)} · menor ${brl(p.resumo.minimo.preco)}` : 'sem buscas') +
            (p.precoAlvo ? ` · alvo ${brl(p.precoAlvo)}` : ''),
          menu: <MenuProduto produto={p} {...acoes} />,
        }))}
      />

      <FormProduto
        open={form.aberto}
        produto={form.produto}
        onClose={() => setForm({ aberto: false, produto: null })}
        onSalvo={() =>
          salvo(form.produto ? `"${form.produto.nome}" salvo.` : 'Produto cadastrado. O robô já começa a buscar.')
        }
      />

      <ConfirmDialog
        open={excluir !== null}
        title="Excluir produto"
        description={
          <>
            O robô para de buscar <b>{excluir?.nome}</b> e o histórico de preços e alertas é apagado. Para só parar por
            um tempo, use <i>Pausar</i>.
          </>
        }
        confirmLabel="Excluir"
        destructive
        loading={excluindo}
        error={erroExcluir}
        onConfirm={confirmarExclusao}
        onClose={() => setExcluir(null)}
      />
      <FloatingAction label="Novo produto" icon={<AddIcon />} onClick={novo} />
    </CorpoDaTela>
  );
}
