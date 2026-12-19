import { useMemo, useState } from 'react';
import { Alert, Dialog, DialogContent, useMediaQuery, useTheme } from '@mui/material';
import type { Simulacao } from '../../../lib/financas/analise';
import {
  lerCancelamento,
  montarCancelamento,
  montarReversao,
  resumoDoCancelamento,
} from '../../../lib/financas/parcelas';
import {
  abaDeAbertura,
  compraDosDados,
  dialogoLargo,
  erroDaReversao,
  erroDoCancelamento,
  erroDosDados,
  estornoDaParcela,
  guardarUltima,
  indiceDoMes,
  mensagemDoCancelamento,
  pagasSugeridas,
  podeCancelar,
  rotuloDoBotaoDeCancelar,
  type AbaTransacao,
} from '../../../lib/financas/transacao';
import type { CompraInput, Item, Parcela } from '../../../types/financas';
import { parseCurrency } from '../../../utils/format';
import { CancelamentoParcelas } from './CancelamentoParcelas';
import { AbasDaTransacao, CabecalhoDaTransacao, RodapeDaTransacao } from './PartesDaTransacao';
import { AbaDosDados } from './AbaDosDados';
import { useEnvioDaTransacao } from './useEnvioDaTransacao';
import { useEstornoDaTransacao } from './useEstornoDaTransacao';
import { useDadosDaCompra } from './useDadosDaCompra';

export interface TransacaoModalProps {
  open: boolean;
  parcela: Parcela | null;
  abaInicial?: AbaTransacao;
  categorias: Item[];
  tiposLancamento: Item[];
  onSalvar: (dados: CompraInput, id?: string) => Promise<void>;
  simular?: (valor: number, numeroParcelas: number, dataCompra: string) => Simulacao | null;
  onClose: () => void;
  onSucesso: (mensagem: string) => void;
  cartaoPadrao?: string;
}

export function FormularioDaTransacao({
  open,
  parcela,
  abaInicial = 'dados',
  categorias,
  tiposLancamento,
  onSalvar,
  simular,
  onClose,
  onSucesso,
  cartaoPadrao,
}: Readonly<TransacaoModalProps>) {
  const theme = useTheme();
  const telaCheia = useMediaQuery(theme.breakpoints.down('sm'));

  const edicao = parcela !== null;
  const cancelamento = parcela ? lerCancelamento(parcela.nomeCompra) : null;
  const cancelavel = podeCancelar(parcela);

  const [aba, setAba] = useState<AbaTransacao>(() => abaDeAbertura(abaInicial, parcela));
  const { dados, mudar } = useDadosDaCompra({ parcela, tiposLancamento, categorias, cartaoPadrao });
  const { salvando, erro, setErro, executar } = useEnvioDaTransacao(onSucesso, onClose);
  const [pagas, setPagas] = useState(() => (parcela ? pagasSugeridas(parcela, indiceDoMes(new Date())) : 1));
  const estorno = useEstornoDaTransacao();
  const { comEstorno, valorEstornoNum, dataEstorno } = estorno;

  const totalOriginal = cancelamento ? cancelamento.totalOriginal : (parcela?.numeroTotalParcela ?? 1);
  const resumo = parcela ? resumoDoCancelamento(parcela, pagas) : null;

  const valorDaCompra = parseCurrency(dados.valor);
  const removidas = totalOriginal - pagas;
  const { numeroParcelas, data } = dados;

  const simulacao = useMemo(
    () => (edicao || !simular || valorDaCompra <= 0 ? null : simular(valorDaCompra, numeroParcelas, data)),
    [edicao, simular, valorDaCompra, numeroParcelas, data],
  );

  function salvarDados() {
    const erroDoFormulario = erroDosDados(dados);
    if (erroDoFormulario) return setErro(erroDoFormulario);
    void executar(
      async () => {
        await onSalvar(compraDosDados(dados, cancelamento), parcela?.id);
        if (!edicao) guardarUltima(localStorage, dados.tipoId, dados.categoriaId);
      },
      edicao ? 'Transação atualizada.' : 'Transação cadastrada.',
    );
  }

  function confirmarCancelamento() {
    if (!parcela) return;
    const { tipoId, categoriaId } = dados;
    const erroDoPedido = erroDoCancelamento(tipoId, categoriaId, comEstorno ? valorEstornoNum : null);
    if (erroDoPedido) return setErro(erroDoPedido);
    void executar(
      async () => {
        if (cancelamento?.pagas !== pagas) {
          await onSalvar(montarCancelamento(parcela, pagas, tipoId, categoriaId || null), parcela.id);
        }
        if (comEstorno) await onSalvar(estornoDaParcela(parcela, valorEstornoNum, dataEstorno, tipoId, categoriaId));
      },
      mensagemDoCancelamento(removidas, comEstorno),
    );
  }

  function reverter() {
    if (!parcela) return;
    const { tipoId, categoriaId } = dados;
    const erroDoPedido = erroDaReversao(tipoId, categoriaId);
    if (erroDoPedido) return setErro(erroDoPedido);
    const reversao = montarReversao(parcela, tipoId, categoriaId || null);
    if (!reversao) return;
    void executar(() => onSalvar(reversao, parcela.id), 'Cancelamento revertido: parcelas restauradas.');
  }

  const larga = dialogoLargo({ edicao, temSimulacao: simulacao !== null, aba });
  const soEstorno = cancelamento?.pagas === pagas;

  return (
    <Dialog
      open={open}
      onClose={salvando ? undefined : onClose}
      fullWidth
      fullScreen={telaCheia}
      maxWidth={larga ? 'md' : 'sm'}
    >
      <CabecalhoDaTransacao parcela={parcela} comAbas={cancelavel} salvando={salvando} aoFechar={onClose} />

      {cancelavel && (
        <AbasDaTransacao
          aba={aba}
          cancelada={cancelamento !== null}
          aoTrocar={(nova) => {
            setAba(nova);
            setErro(null);
          }}
        />
      )}

      <DialogContent dividers={!cancelavel} sx={{ p: 0 }}>
        {erro && (
          <Alert severity="error" sx={{ m: 2, mb: 0 }} onClose={() => setErro(null)}>
            {erro}
          </Alert>
        )}

        {aba === 'dados' && (
          <AbaDosDados
            dados={dados}
            mudar={mudar}
            edicao={edicao}
            cancelamento={cancelamento}
            categorias={categorias}
            tiposLancamento={tiposLancamento}
            simulacao={simulacao}
          />
        )}

        {aba === 'cancelar' && parcela && resumo && (
          <CancelamentoParcelas
            dataCompra={parcela.dataCompra}
            valorParcela={resumo.valorParcela}
            valorOriginal={resumo.valorOriginal}
            valorPago={resumo.valorPago}
            valorRemovido={resumo.valorRemovido}
            totalOriginal={totalOriginal}
            pagas={pagas}
            setPagas={setPagas}
            {...estorno}
          />
        )}
      </DialogContent>

      <RodapeDaTransacao
        aba={aba}
        cancelamento={cancelamento}
        salvando={salvando}
        rotuloDoSalvar={edicao ? 'Salvar alterações' : 'Cadastrar'}
        rotuloDoCancelar={rotuloDoBotaoDeCancelar(cancelamento, pagas, removidas)}
        cancelarDesabilitado={soEstorno && !comEstorno}
        aoFechar={onClose}
        aoSalvar={salvarDados}
        aoCancelar={confirmarCancelamento}
        aoReverter={reverter}
      />
    </Dialog>
  );
}
