import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  FormControlLabel,
  InputAdornment,
  Radio,
  RadioGroup,
  Switch,
  TextField,
  Typography,
} from '@mui/material';
import { Modal } from '../../components/ui/Modal';
import { rotuloMesLongo, mesIdx } from '../../lib/financas/parcelas';
import type { AntecipacaoInput, Lancamento } from '../../types/contas';
import type { Financiamento } from '../../lib/financas/visaoMensal';
import { formatCurrency, maskCurrencyInput, parseCurrency, toCurrencyInput } from '../../utils/format';

interface ValorDialogProps {
  lancamento: Lancamento | null;
  onConfirmar: (valor: number, paga: boolean) => Promise<void>;
  onClose: () => void;
}

export function ValorDialog({ lancamento, onConfirmar, onClose }: Readonly<ValorDialogProps>) {
  const [texto, setTexto] = useState('');
  const [paga, setPaga] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    if (!lancamento) return;
    setTexto(toCurrencyInput(lancamento.valor));
    setPaga(false);
    setErro(null);
  }, [lancamento]);

  async function confirmar() {
    const valor = parseCurrency(texto);
    if (!(valor > 0)) return setErro('Informe o valor da conta.');
    setSalvando(true);
    try {
      await onConfirmar(valor, paga);
      onClose();
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Erro ao salvar.');
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Modal
      open={Boolean(lancamento)}
      onClose={salvando ? () => undefined : onClose}
      title={`Valor de ${lancamento?.descricao ?? ''}`}
      maxWidth="xs"
      actions={
        <>
          <Button variant="outlined" onClick={onClose} disabled={salvando}>
            Cancelar
          </Button>
          <Button
            variant="contained"
            onClick={confirmar}
            disabled={salvando}
            startIcon={salvando ? <CircularProgress size={16} color="inherit" /> : undefined}
          >
            Confirmar valor
          </Button>
        </>
      }
    >
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          A estimativa era {formatCurrency(lancamento?.valor ?? 0)}. Os próximos meses passam a usar o valor informado
          como estimativa.
        </Typography>
        <TextField
          label="Valor da conta"
          value={texto}
          onChange={(e) => setTexto(maskCurrencyInput(e.target.value.replace('-', '')))}
          slotProps={{
            input: { startAdornment: <InputAdornment position="start">R$</InputAdornment> },
            htmlInput: { inputMode: 'decimal' },
          }}
          autoFocus
        />
        <FormControlLabel
          control={<Switch checked={paga} onChange={(e) => setPaga(e.target.checked)} />}
          label="Já está paga"
        />
        {erro && <Alert severity="error">{erro}</Alert>}
      </Box>
    </Modal>
  );
}

interface ExcluirContaDialogProps {
  conta: { id: string; descricao: string } | null;
  competencia: string;
  onExcluir: (id: string, encerrar: boolean) => Promise<void>;
  onClose: () => void;
  onSucesso: (mensagem: string) => void;
}

export function ExcluirContaDialog({
  conta,
  competencia,
  onExcluir,
  onClose,
  onSucesso,
}: Readonly<ExcluirContaDialogProps>) {
  const [modo, setModo] = useState<'encerrar' | 'apagar'>('encerrar');
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const mes = rotuloMesLongo(
    mesIdx({ ano: Number(competencia.slice(0, 4)), mes: Number(competencia.slice(5, 7)) }),
  ).toLowerCase();

  useEffect(() => {
    if (conta) {
      setModo('encerrar');
      setErro(null);
    }
  }, [conta]);

  async function confirmar() {
    if (!conta) return;
    setSalvando(true);
    try {
      await onExcluir(conta.id, modo === 'encerrar');
      onSucesso(modo === 'encerrar' ? 'Conta encerrada.' : 'Conta excluída.');
      onClose();
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Erro ao excluir.');
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Modal
      open={Boolean(conta)}
      onClose={salvando ? () => undefined : onClose}
      title={`Excluir ${conta?.descricao ?? ''}`}
      maxWidth="xs"
      actions={
        <>
          <Button variant="outlined" onClick={onClose} disabled={salvando}>
            Cancelar
          </Button>
          <Button
            variant="contained"
            color="error"
            onClick={confirmar}
            disabled={salvando}
            startIcon={salvando ? <CircularProgress size={16} color="inherit" /> : undefined}
          >
            {modo === 'encerrar' ? 'Encerrar conta' : 'Apagar tudo'}
          </Button>
        </>
      }
    >
      <RadioGroup value={modo} onChange={(e) => setModo(e.target.value as 'encerrar' | 'apagar')} sx={{ gap: 1.5 }}>
        <FormControlLabel
          value="encerrar"
          control={<Radio />}
          sx={{ alignItems: 'flex-start', '& .MuiRadio-root': { mt: -0.75 } }}
          label={
            <Box>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                Encerrar a partir de {mes}
              </Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                Some deste mês em diante. Os meses anteriores continuam no histórico.
              </Typography>
            </Box>
          }
        />
        <FormControlLabel
          value="apagar"
          control={<Radio />}
          sx={{ alignItems: 'flex-start', '& .MuiRadio-root': { mt: -0.75 } }}
          label={
            <Box>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                Apagar a conta e todo o histórico
              </Typography>
              <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                Use se ela foi cadastrada por engano. Não pode ser desfeito.
              </Typography>
            </Box>
          }
        />
      </RadioGroup>
      {erro && (
        <Alert severity="error" sx={{ mt: 2 }}>
          {erro}
        </Alert>
      )}
    </Modal>
  );
}

interface AntecipacaoDialogProps {
  financiamento: Financiamento | null;
  onAntecipar: (contaId: string, dados: AntecipacaoInput) => Promise<void>;
  onClose: () => void;
  onSucesso: (mensagem: string) => void;
}

const hojeIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** Dar baixa nas últimas parcelas de um financiamento pagas antes do vencimento. */
export function AntecipacaoDialog({
  financiamento: f,
  onAntecipar,
  onClose,
  onSucesso,
}: Readonly<AntecipacaoDialogProps>) {
  const [quantidade, setQuantidade] = useState('1');
  const [valorPago, setValorPago] = useState('');
  const [data, setData] = useState(hojeIso());
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    if (!f) return;
    setQuantidade('1');
    setValorPago('');
    setData(hojeIso());
    setErro(null);
  }, [f]);

  const maximo = f?.antecipaveis ?? 0;
  const n = Math.floor(Number(quantidade));
  const valida = Number.isFinite(n) && n >= 1 && n <= maximo;
  const ultimaPaga = f ? f.total - f.antecipadas : 0;

  async function confirmar() {
    if (!f) return;
    if (!valida) return setErro(`Informe de 1 a ${maximo} parcelas.`);
    const valor = valorPago.trim() ? parseCurrency(valorPago) : null;
    if (valor !== null && !(valor > 0)) return setErro('O valor pago precisa ser maior que zero.');
    if (!data) return setErro('Informe o dia do pagamento.');
    setSalvando(true);
    try {
      await onAntecipar(f.contaId, { parcelas: n, valorPago: valor, dataPagamento: data });
      onSucesso(`${n} ${n === 1 ? 'parcela antecipada' : 'parcelas antecipadas'} em ${f.descricao}.`);
      onClose();
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Erro ao antecipar.');
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Modal
      open={Boolean(f)}
      onClose={salvando ? () => undefined : onClose}
      title={`Antecipar parcelas · ${f?.descricao ?? ''}`}
      maxWidth="xs"
      actions={
        <>
          <Button variant="outlined" onClick={onClose} disabled={salvando}>
            Cancelar
          </Button>
          <Button
            variant="contained"
            onClick={confirmar}
            disabled={salvando || !valida}
            startIcon={salvando ? <CircularProgress size={16} color="inherit" /> : undefined}
          >
            Dar baixa
          </Button>
        </>
      }
    >
      {f && (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            Dá baixa nas últimas parcelas, de trás para frente. Elas deixam de ser cobradas nos meses delas e o
            financiamento passa a terminar antes.
          </Typography>
          <TextField
            label="Quantas das últimas parcelas você pagou"
            type="number"
            value={quantidade}
            onChange={(e) => setQuantidade(e.target.value)}
            slotProps={{ htmlInput: { min: 1, max: maximo, step: 1, inputMode: 'numeric' } }}
            helperText={
              valida
                ? `Parcelas ${ultimaPaga - n + 1} a ${ultimaPaga} (${rotuloMesLongo(f.fimIdx - n + 1).toLowerCase()} a ${rotuloMesLongo(f.fimIdx).toLowerCase()}) · ${formatCurrency(n * f.valor)} no valor cheio`
                : `De 1 a ${maximo}`
            }
            error={!valida && quantidade !== ''}
            autoFocus
          />
          <TextField
            label="Quanto você pagou (opcional)"
            value={valorPago}
            onChange={(e) => setValorPago(maskCurrencyInput(e.target.value.replace('-', '')))}
            placeholder={valida ? toCurrencyInput(n * f.valor) : undefined}
            helperText="Com o desconto dos juros. Se preencher, entra como gasto pago no mês do pagamento."
            slotProps={{
              input: { startAdornment: <InputAdornment position="start">R$</InputAdornment> },
              htmlInput: { inputMode: 'decimal' },
            }}
          />
          <TextField
            label="Dia do pagamento"
            type="date"
            value={data}
            onChange={(e) => setData(e.target.value)}
            slotProps={{ inputLabel: { shrink: true } }}
          />
          {erro && <Alert severity="error">{erro}</Alert>}
        </Box>
      )}
    </Modal>
  );
}
