import { useEffect, useState } from 'react';
import { Alert, FormControlLabel, InputAdornment, Stack, Switch, TextField, Typography } from '@mui/material';
import { Modal } from '../../components/ui/Modal';
import { AcoesDoDialogo } from '../../components/ui/AcoesDoDialogo';
import type { Lancamento } from '../../types/contas';
import { formatCurrency, parseCurrency, toCurrencyInput } from '../../utils/format';
import { valorSemSinal } from './dialogos';
import { mensagemDoErro } from '../../utils/erros';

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
      setErro(mensagemDoErro(e, 'Erro ao salvar.'));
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
        <AcoesDoDialogo onCancelar={onClose} onClick={confirmar} ocupado={salvando}>
          Confirmar valor
        </AcoesDoDialogo>
      }
    >
      <Stack spacing={2}>
        <Typography variant="body2" color="text.secondary">
          A estimativa era {formatCurrency(lancamento?.valor ?? 0)}. Os próximos meses passam a usar o valor informado
          como estimativa.
        </Typography>
        <TextField
          label="Valor da conta"
          value={texto}
          onChange={(e) => setTexto(valorSemSinal(e.target.value))}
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
      </Stack>
    </Modal>
  );
}
