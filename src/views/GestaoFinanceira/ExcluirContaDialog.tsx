import { useEffect, useState } from 'react';
import { Alert, Box, FormControlLabel, Radio, RadioGroup, Typography } from '@mui/material';
import { Modal } from '../../components/ui/Modal';
import { AcoesDoDialogo } from '../../components/ui/AcoesDoDialogo';
import { mensagemDaExclusao, mesDaCompetencia } from './dialogos';
import { mensagemDoErro } from '../../utils/erros';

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
  const mes = mesDaCompetencia(competencia);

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
      onSucesso(mensagemDaExclusao(modo === 'encerrar'));
      onClose();
    } catch (e) {
      setErro(mensagemDoErro(e, 'Erro ao excluir.'));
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
        <AcoesDoDialogo onCancelar={onClose} color="error" onClick={confirmar} ocupado={salvando}>
          {modo === 'encerrar' ? 'Encerrar conta' : 'Apagar tudo'}
        </AcoesDoDialogo>
      }
    >
      <RadioGroup
        value={modo}
        onChange={(e) => setModo(e.target.value === 'apagar' ? 'apagar' : 'encerrar')}
        sx={{ gap: 1.5 }}
      >
        <FormControlLabel
          value="encerrar"
          control={<Radio />}
          sx={{ alignItems: 'flex-start', '& .MuiRadio-root': { mt: -0.75 } }}
          label={
            <Box>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                Encerrar a partir de {mes}
              </Typography>
              <Typography variant="body2" color="text.secondary">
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
              <Typography variant="body2" color="text.secondary">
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
