import { useMemo, useState } from 'react';
import { Alert, Box, Dialog, DialogContent, DialogTitle, IconButton, useMediaQuery, useTheme } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { useUsuario } from '../../../contexts/AuthContext';
import { usePessoa } from '../../../contexts/PessoaContext';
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
  dadosDaParcela,
  dadosDeCompraNova,
  erroDaReversao,
  erroDoCancelamento,
  erroDosDados,
  estornoDaParcela,
  guardarUltima,
  lerUltima,
  mensagemDoCancelamento,
  pagasSugeridas,
  podeCancelar,
  rotuloDoBotaoDeCancelar,
  type AbaTransacao,
  type DadosDaCompra,
} from '../../../lib/financas/transacao';
import type { CompraInput, Item, Parcela } from '../../../types/financas';
import { parseCurrency, todayISO } from '../../../utils/format';
import { CamposDaCompra } from './CamposDaCompra';
import { CancelamentoParcelas } from './CancelamentoParcelas';
import { ImpactoCompra } from './ImpactoCompra';
import { AbasDaTransacao, RodapeDaTransacao, TituloDaTransacao } from './PartesDaTransacao';

interface TransacaoModalProps {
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

const ERRO_GENERICO = 'Não foi possível concluir a operação.';

const mesDeHoje = () => {
  const hoje = new Date();
  return hoje.getFullYear() * 12 + hoje.getMonth();
};

export function TransacaoModal(props: Readonly<TransacaoModalProps>) {
  const { open, parcela, abaInicial } = props;
  const [abertura, setAbertura] = useState(0);
  const [visto, setVisto] = useState({ open, parcela, abaInicial });
  if (visto.open !== open || visto.parcela !== parcela || visto.abaInicial !== abaInicial) {
    setVisto({ open, parcela, abaInicial });
    if (open) setAbertura((n) => n + 1);
  }
  return <FormularioDaTransacao key={abertura} {...props} />;
}

function FormularioDaTransacao({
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
  const { pessoas } = usePessoa();
  const usuario = useUsuario();
  const theme = useTheme();
  const telaCheia = useMediaQuery(theme.breakpoints.down('sm'));

  const edicao = parcela !== null;
  const cancelamento = parcela ? lerCancelamento(parcela.nomeCompra) : null;
  const cancelavel = podeCancelar(parcela);

  const [aba, setAba] = useState<AbaTransacao>(() => abaDeAbertura(abaInicial, parcela));
  const [dados, setDados] = useState<DadosDaCompra>(() => {
    if (parcela)
      return dadosDaParcela(
        parcela,
        pessoas.map((p) => p.nome),
        tiposLancamento,
        categorias,
        todayISO(),
      );
    const pessoa = pessoas.find((p) => p.id === usuario.id)?.nome ?? usuario.nome;
    const ultima = lerUltima(localStorage);
    return dadosDeCompraNova({ pessoa, hoje: todayISO(), cartaoPadrao, ultima, tiposLancamento, categorias });
  });
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [pagas, setPagas] = useState(() => (parcela ? pagasSugeridas(parcela, mesDeHoje()) : 1));
  const [comEstorno, setComEstorno] = useState(false);
  const [valorEstorno, setValorEstorno] = useState('');
  const [dataEstorno, setDataEstorno] = useState(todayISO());

  const totalOriginal = cancelamento ? cancelamento.totalOriginal : (parcela?.numeroTotalParcela ?? 1);
  const resumo = parcela ? resumoDoCancelamento(parcela, pagas) : null;

  const mudar = <K extends keyof DadosDaCompra>(campo: K, valor: DadosDaCompra[K]) =>
    setDados((atual) => ({ ...atual, [campo]: valor }));

  const valorDaCompra = parseCurrency(dados.valor);
  const valorEstornoNum = Math.abs(parseCurrency(valorEstorno));
  const removidas = totalOriginal - pagas;
  const { numeroParcelas, data } = dados;

  const simulacao = useMemo(
    () => (edicao || !simular || valorDaCompra <= 0 ? null : simular(valorDaCompra, numeroParcelas, data)),
    [edicao, simular, valorDaCompra, numeroParcelas, data],
  );

  async function executar(acao: () => Promise<void>, mensagem: string) {
    setErro(null);
    setSalvando(true);
    try {
      await acao();
      onSucesso(mensagem);
      onClose();
    } catch (e) {
      setErro(e instanceof Error ? e.message : ERRO_GENERICO);
    } finally {
      setSalvando(false);
    }
  }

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

  const larga = Boolean((!edicao && simulacao) || aba === 'cancelar');
  const soEstorno = cancelamento?.pagas === pagas;

  return (
    <Dialog
      open={open}
      onClose={salvando ? undefined : onClose}
      fullWidth
      fullScreen={telaCheia}
      maxWidth={larga ? 'md' : 'sm'}
    >
      <DialogTitle
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: 2,
          pb: cancelavel ? 0 : 2,
        }}
      >
        <Box sx={{ minWidth: 0 }}>
          <TituloDaTransacao parcela={parcela} />
        </Box>
        <IconButton aria-label="Fechar" onClick={onClose} disabled={salvando} size="small">
          <CloseIcon />
        </IconButton>
      </DialogTitle>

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
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: simulacao ? 'minmax(0, 1.25fr) minmax(0, 1fr)' : '1fr' },
            }}
          >
            <CamposDaCompra
              dados={dados}
              mudar={mudar}
              modo={edicao ? 'edicao' : 'nova'}
              cancelamento={cancelamento}
              categorias={categorias}
              tiposLancamento={tiposLancamento}
            />
            {simulacao && <ImpactoCompra simulacao={simulacao} numeroParcelas={numeroParcelas} />}
          </Box>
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
            comEstorno={comEstorno}
            setComEstorno={setComEstorno}
            valorEstorno={valorEstorno}
            setValorEstorno={setValorEstorno}
            valorEstornoNum={valorEstornoNum}
            dataEstorno={dataEstorno}
            setDataEstorno={setDataEstorno}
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
