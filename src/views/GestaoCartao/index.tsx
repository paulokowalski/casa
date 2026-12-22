import { useEffect, useMemo, useState } from 'react';
import { Alert, Box } from '@mui/material';
import PictureAsPdfOutlinedIcon from '@mui/icons-material/PictureAsPdfOutlined';
import AddIcon from '@mui/icons-material/Add';
import { AvisoErro } from '../../components/ui/AvisoErro';
import { PageHeader } from '../../components/ui/PageHeader';
import { FloatingAction } from '../../components/ui/FloatingAction';
import type { AcaoPrincipal } from '../../components/ui/acaoPrincipal';
import { TransacaoModal } from './Transacoes/TransacaoModal';
import type { AbaTransacao } from '../../lib/financas/transacao';
import { TransacoesTable } from './Transacoes/TransacoesTable';
import type { AcaoTransacao } from '../../lib/financas/transacoes';
import { ExclusaoTransacaoDialog } from './Transacoes/ExclusaoTransacaoDialog';
import { ExtratoCompraDialog } from './Transacoes/ExtratoCompraDialog';
import { GestaoCartaoProvider, useGestaoCartao } from '../../contexts/GestaoCartaoContext';
import { useToast } from '../../contexts/ToastContext';
import { TODOS } from '../../services/financas';
import { simularCompra } from '../../lib/financas/analise';
import { exportarGastosCartaoPdf } from '../../lib/pdf/gastosCartaoPdf';
import { calcularProximosMeses } from '../../lib/financas/proximosMeses';
import type { MesRef } from '../../lib/financas/parcelas';
import type { Parcela } from '../../types/financas';
import { MONTHS_PT } from '../../utils/format';
import { Filtro } from './Filtro';
import { ProximosMeses } from './ProximosMeses';
import { Resumo } from './Resumo';
import { MaioresGastos, PorCartao, PorCategoria, PorDiaDaSemana } from './Graficos';
import { EvolucaoMensal } from './Graficos/EvolucaoMensal';
import { AbasDaTela } from '../../components/ui/AbasDaTela';
import { useAbaNaUrl } from '../../hooks/useAbaNaUrl';
import { BotaoComEspera } from '../../components/ui/BotaoComEspera';
import { CorpoDaTela } from '../../components/ui/Coluna';
import { filtroDeUltimaParcela } from './indicadores';
import { mensagemDoErro } from '../../utils/erros';

const ABAS = [
  { id: 'transacoes', rotulo: 'Transações' },
  { id: 'analise', rotulo: 'Análise' },
] as const;
const IDS_ABAS = ABAS.map((a) => a.id);

const linha = (colunas: object) => ({
  display: 'grid',
  gridTemplateColumns: { xs: '1fr', ...colunas },
  gap: { xs: 2, md: 2.5 },
});

function GestaoCartaoConteudo() {
  const ctx = useGestaoCartao();
  const { notify } = useToast();
  const [modal, setModal] = useState<{ parcela: Parcela | null; aba: AbaTransacao } | null>(null);
  const [paraExcluir, setParaExcluir] = useState<Parcela | null>(null);
  const [extrato, setExtrato] = useState<Parcela | null>(null);
  const [categoria, setCategoria] = useState<string | null>(null);
  const [exportando, setExportando] = useState(false);
  const [aba, irPara] = useAbaNaUrl(IDS_ABAS, 'transacoes');
  const filtrarCategoria = (c: string | null) => {
    setCategoria(c);
    if (c) irPara('transacoes');
  };

  useEffect(() => setCategoria(null), [ctx.filtrosAplicados]);

  const recorrentes = useMemo(() => new Set((ctx.analise?.recorrentes ?? []).map((r) => r.nome)), [ctx.analise]);
  const nomeMes = ctx.filtrosAplicados ? MONTHS_PT[Number(ctx.filtrosAplicados.mes) - 1] : '';
  const soUltimas = ctx.transacoes !== ctx.parcelasMes;

  const onAcao = (acao: AcaoTransacao, p: Parcela) => {
    if (acao === 'parcelas') setExtrato(p);
    else if (acao === 'excluir') setParaExcluir(p);
    else setModal({ parcela: p, aba: acao === 'cancelar' ? 'cancelar' : 'dados' });
  };
  const abrirMes = (ref: MesRef) => {
    ctx.setUltimaParcela(TODOS);
    void ctx.irParaMes(ref);
  };
  const nova = () => setModal({ parcela: null, aba: 'dados' });

  async function exportarPdf() {
    const f = ctx.filtrosAplicados;
    if (!f) return;
    setExportando(true);
    try {
      await exportarGastosCartaoPdf({
        ano: f.ano,
        mes: f.mes,
        pessoa: f.pessoa,
        cartao: f.cartao,
        parcelasMes: ctx.parcelasMes,
        listadas: ctx.transacoes,
        proximos: ctx.proximos ? calcularProximosMeses(ctx.proximos, ctx.orcamento) : null,
        filtroUltimaParcela: filtroDeUltimaParcela(soUltimas, ctx.ultimaParcela),
      });
    } catch (e) {
      notify(mensagemDoErro(e, 'Não foi possível gerar o PDF.'), 'error');
    } finally {
      setExportando(false);
    }
  }

  const simular = (valor: number, n: number, primeiraFatura: string) =>
    ctx.analise ? simularCompra(ctx.analise, valor, n, primeiraFatura, ctx.orcamento) : null;

  const principal: AcaoPrincipal = { label: 'Nova transação', icon: <AddIcon />, onClick: nova };

  return (
    <CorpoDaTela>
      <PageHeader
        principal={principal}
        section="Finanças"
        title="Gestão de Cartão"
        subtitle="Gastos, parcelamentos e compromissos futuros"
        actions={
          <BotaoComEspera
            variant="outlined"
            onClick={exportarPdf}
            disabled={!ctx.filtrosAplicados || ctx.loading || !ctx.proximos}
            ocupado={exportando}
            startIcon={<PictureAsPdfOutlinedIcon />}
          >
            Exportar PDF
          </BotaoComEspera>
        }
      />

      <Filtro />
      {ctx.erroFiltros && <AvisoErro mensagem={ctx.erroFiltros} tentar={ctx.tentarDeNovo} />}
      {!ctx.filtrosAplicados && !ctx.carregando && !ctx.erroFiltros && (
        <Alert severity="info">Escolha o ano, o mês e a pessoa.</Alert>
      )}
      {ctx.erro && <AvisoErro mensagem={ctx.erro} tentar={ctx.recarregar} />}

      {ctx.erro ? null : (
        <>
          <Resumo />

          <AbasDaTela abas={ABAS} valor={aba} onMudar={irPara} rotulo="Partes da Gestão de Cartão" />

          {aba === 'transacoes' ? (
            <TransacoesTable
              titulo={`${nomeMes ? `Transações de ${nomeMes}` : 'Transações'}${soUltimas ? ' · filtro de parcelas que terminam' : ''}`}
              parcelas={ctx.transacoes}
              loading={ctx.loading}
              categoria={categoria}
              onLimparCategoria={() => setCategoria(null)}
              recorrentes={recorrentes}
              onAcao={onAcao}
              parcelasMes={ctx.parcelasMes}
              registros={ctx.registros}
              onAbrirMes={abrirMes}
              consulta={JSON.stringify(ctx.filtrosAplicados)}
            />
          ) : (
            <>
              <Box sx={linha({ lg: 'minmax(0, 2fr) minmax(320px, 1fr)' })}>
                <EvolucaoMensal />
                <PorCategoria selecionada={categoria} onSelecionar={filtrarCategoria} />
              </Box>
              <ProximosMeses />
              <Box sx={linha({ md: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(3, minmax(0, 1fr))' })}>
                <PorCartao />
                <PorDiaDaSemana />
                <MaioresGastos />
              </Box>
            </>
          )}
        </>
      )}

      <TransacaoModal
        open={Boolean(modal)}
        parcela={modal?.parcela ?? null}
        abaInicial={modal?.aba}
        categorias={ctx.categorias}
        tiposLancamento={ctx.tiposLancamento}
        onSalvar={ctx.salvarCompra}
        simular={simular}
        onClose={() => setModal(null)}
        onSucesso={notify}
        cartaoPadrao={
          ctx.cartoes.find((c) => c.codigo === ctx.filtrosAplicados?.cartao && c.codigo !== TODOS)?.descricao
        }
      />
      <ExtratoCompraDialog parcela={extrato} onClose={() => setExtrato(null)} />
      <ExclusaoTransacaoDialog
        parcela={paraExcluir}
        onExcluir={ctx.excluirCompra}
        onClose={() => setParaExcluir(null)}
        onSucesso={notify}
        onCancelarParcelas={(p) => {
          setParaExcluir(null);
          setModal({ parcela: p, aba: 'cancelar' });
        }}
      />
      <FloatingAction {...principal} />
    </CorpoDaTela>
  );
}

export function GestaoCartao() {
  return (
    <GestaoCartaoProvider>
      <GestaoCartaoConteudo />
    </GestaoCartaoProvider>
  );
}
