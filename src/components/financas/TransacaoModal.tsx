import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Stack,
  Tab,
  Tabs,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { useUsuario } from '../../contexts/AuthContext';
import { usePessoa } from '../../contexts/PessoaContext';
import type { Simulacao } from '../../lib/financas/analise';
import {
  lerCancelamento,
  montarCancelamento,
  montarReversao,
  nomeSemMarcacao,
  resumoDoCancelamento,
  valorParcelaDe,
} from '../../lib/financas/parcelas';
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
} from '../../lib/financas/transacao';
import type { CompraInput, Item, Parcela } from '../../types/financas';
import { formatCurrency, parseCurrency, todayISO } from '../../utils/format';
import { BotaoComEspera } from '../ui/BotaoComEspera';
import { CamposDaCompra } from './CamposDaCompra';
import { CancelamentoParcelas } from './CancelamentoParcelas';
import { ImpactoCompra } from './ImpactoCompra';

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

function TituloDaTransacao({ parcela }: Readonly<{ parcela: Parcela | null }>) {
  if (!parcela) return <>Nova transação</>;
  const valorDaParcela = valorParcelaDe(parcela.valorTotal, parcela.numeroTotalParcela);
  return (
    <>
      Editar transação
      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, fontWeight: 400 }}>
        {nomeSemMarcacao(parcela.nomeCompra)} · {formatCurrency(parcela.valorTotal)} em {parcela.numeroTotalParcela}x de{' '}
        {formatCurrency(valorDaParcela)} · {parcela.nomeCartao}
      </Typography>
    </>
  );
}

export function TransacaoModal({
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

  const [aba, setAba] = useState<AbaTransacao>('dados');
  const [dados, setDados] = useState<DadosDaCompra>(() =>
    dadosDeCompraNova({ pessoa: '', hoje: todayISO(), cartaoPadrao, ultima: {}, tiposLancamento, categorias }),
  );
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [pagas, setPagas] = useState(1);
  const [comEstorno, setComEstorno] = useState(false);
  const [valorEstorno, setValorEstorno] = useState('');
  const [dataEstorno, setDataEstorno] = useState(todayISO());

  const totalOriginal = cancelamento ? cancelamento.totalOriginal : (parcela?.numeroTotalParcela ?? 1);
  const resumo = parcela ? resumoDoCancelamento(parcela, pagas) : null;

  useEffect(() => {
    if (!open) return;
    setErro(null);
    setSalvando(false);
    setComEstorno(false);
    setValorEstorno('');
    setDataEstorno(todayISO());
    setAba(abaDeAbertura(abaInicial, parcela));
    if (parcela) {
      const nomes = pessoas.map((p) => p.nome);
      setDados(dadosDaParcela(parcela, nomes, tiposLancamento, categorias, todayISO()));
      setPagas(pagasSugeridas(parcela, mesDeHoje()));
      return;
    }
    const pessoa = pessoas.find((p) => p.id === usuario.id)?.nome ?? usuario.nome;
    const ultima = lerUltima(localStorage);
    setDados(dadosDeCompraNova({ pessoa, hoje: todayISO(), cartaoPadrao, ultima, tiposLancamento, categorias }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, parcela, abaInicial]);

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
        <Tabs
          value={aba}
          onChange={(_e, nova: AbaTransacao) => {
            setAba(nova);
            setErro(null);
          }}
          sx={{ px: 3, borderBottom: 1, borderColor: 'divider' }}
        >
          <Tab value="dados" label="Dados da compra" />
          <Tab
            value="cancelar"
            label={cancelamento ? 'Cancelamento' : 'Cancelar parcelas'}
            sx={{ color: 'error.main', '&.Mui-selected': { color: 'error.main' } }}
          />
        </Tabs>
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

      <DialogActions
        sx={{ justifyContent: aba === 'cancelar' && cancelamento ? 'space-between' : 'flex-end', flexWrap: 'wrap' }}
      >
        {aba === 'cancelar' && cancelamento && (
          <Button onClick={reverter} disabled={salvando} color="inherit">
            Reverter cancelamento ({cancelamento.totalOriginal}x)
          </Button>
        )}
        <Stack direction="row" spacing={1}>
          <Button variant="outlined" onClick={onClose} disabled={salvando}>
            Fechar
          </Button>
          {aba === 'dados' ? (
            <BotaoComEspera onClick={salvarDados} ocupado={salvando}>
              {edicao ? 'Salvar alterações' : 'Cadastrar'}
            </BotaoComEspera>
          ) : (
            <BotaoComEspera
              color="error"
              onClick={confirmarCancelamento}
              disabled={soEstorno && !comEstorno}
              ocupado={salvando}
            >
              {rotuloDoBotaoDeCancelar(cancelamento, pagas, removidas)}
            </BotaoComEspera>
          )}
        </Stack>
      </DialogActions>
    </Dialog>
  );
}
