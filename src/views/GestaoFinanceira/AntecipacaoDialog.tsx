import { useEffect, useState } from 'react';
import { Alert, InputAdornment, Stack, TextField, Typography } from '@mui/material';
import { Modal } from '../../components/ui/Modal';
import { AcoesDoDialogo } from '../../components/ui/AcoesDoDialogo';
import type { AntecipacaoInput } from '../../types/contas';
import type { Financiamento } from '../../lib/financas/visaoMensal';
import { toCurrencyInput, todayISO } from '../../utils/format';
import { faixaDaAntecipacao, quantidadeValida, validarAntecipacao } from './financiamentos';
import { mensagemDaAntecipacao, valorSemSinal } from './dialogos';
import { mensagemDoErro } from '../../utils/erros';

interface AntecipacaoDialogProps {
  financiamento: Financiamento | null;
  onAntecipar: (contaId: string, dados: AntecipacaoInput) => Promise<void>;
  onClose: () => void;
  onSucesso: (mensagem: string) => void;
}

export function AntecipacaoDialog({
  financiamento: f,
  onAntecipar,
  onClose,
  onSucesso,
}: Readonly<AntecipacaoDialogProps>) {
  const [quantidade, setQuantidade] = useState('1');
  const [valorPago, setValorPago] = useState('');
  const [data, setData] = useState(todayISO);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    if (!f) return;
    setQuantidade('1');
    setValorPago('');
    setData(todayISO());
    setErro(null);
  }, [f]);

  const maximo = f?.antecipaveis ?? 0;
  const n = quantidadeValida(quantidade, maximo);
  const valida = n !== null;

  async function confirmar() {
    if (!f) return;
    const r = validarAntecipacao(quantidade, valorPago, data, maximo);
    if (!r.ok) return setErro(r.erro);
    const qtd = r.dados.parcelas;
    setSalvando(true);
    try {
      await onAntecipar(f.contaId, r.dados);
      onSucesso(mensagemDaAntecipacao(qtd, f.descricao));
      onClose();
    } catch (e) {
      setErro(mensagemDoErro(e, 'Erro ao antecipar.'));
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
        <AcoesDoDialogo onCancelar={onClose} onClick={confirmar} disabled={!valida} ocupado={salvando}>
          Dar baixa
        </AcoesDoDialogo>
      }
    >
      {f && (
        <Stack spacing={2}>
          <Typography variant="body2" color="text.secondary">
            Dá baixa nas últimas parcelas, de trás para frente. Elas deixam de ser cobradas nos meses delas e o
            financiamento passa a terminar antes.
          </Typography>
          <TextField
            label="Quantas das últimas parcelas você pagou"
            type="number"
            value={quantidade}
            onChange={(e) => setQuantidade(e.target.value)}
            slotProps={{ htmlInput: { min: 1, max: maximo, step: 1, inputMode: 'numeric' } }}
            helperText={n !== null ? faixaDaAntecipacao(f, n) : `De 1 a ${maximo}`}
            error={!valida && quantidade !== ''}
            autoFocus
          />
          <TextField
            label="Quanto você pagou (opcional)"
            value={valorPago}
            onChange={(e) => setValorPago(valorSemSinal(e.target.value))}
            placeholder={n !== null ? toCurrencyInput(n * f.valor) : undefined}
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
        </Stack>
      )}
    </Modal>
  );
}
