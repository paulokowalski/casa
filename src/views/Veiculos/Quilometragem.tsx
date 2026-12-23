import { useState } from 'react';
import { Alert, Button, Stack, TextField, Typography } from '@mui/material';
import SpeedOutlinedIcon from '@mui/icons-material/SpeedOutlined';
import { AcoesDoDialogo } from '../../components/ui/AcoesDoDialogo';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Modal } from '../../components/ui/Modal';
import { emKm, textoDaQuilometragem } from '../../lib/veiculos/cuidados';
import { veiculosService } from '../../services/veiculos';
import type { QuilometragemRegistrada, Veiculo } from '../../types/veiculos';
import { kmDigitado } from './fichaDoVeiculo';
import { erroDaQuilometragem } from './formCuidado';
import { useGravacao } from './useGravacao';

interface DialogoProps {
  veiculo: Veiculo;
  onClose: () => void;
  onSalvo: (mensagem: string) => void;
}

function AtualizarKm({ veiculo, onClose, onSalvo, onApagar }: Readonly<DialogoProps & { onApagar: () => void }>) {
  const [texto, setTexto] = useState('');
  const { ocupado, erro, gravar } = useGravacao(() => onSalvo('Quilometragem registrada.'));
  const atual = veiculo.quilometragem?.km ?? null;
  const km = kmDigitado(texto);
  const erroDoCampo = erroDaQuilometragem(texto, atual);

  return (
    <Modal
      open
      onClose={ocupado ? () => undefined : onClose}
      title="Atualizar quilometragem"
      maxWidth="xs"
      actions={
        <AcoesDoDialogo
          onCancelar={onClose}
          onClick={() => km !== null && gravar(veiculosService.registrarQuilometragem(veiculo.id, km))}
          disabled={km === null || !!erroDoCampo}
          ocupado={ocupado}
        >
          Registrar
        </AcoesDoDialogo>
      }
    >
      <Stack spacing={2}>
        <TextField
          label="Quilometragem de hoje"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          slotProps={{ htmlInput: { inputMode: 'numeric' } }}
          error={!!erroDoCampo}
          helperText={erroDoCampo ?? (atual !== null ? `A última é ${emKm(atual)}.` : null)}
          autoFocus
          fullWidth
        />
        {atual !== null && (
          <Button color="error" sx={{ alignSelf: 'start' }} disabled={ocupado} onClick={onApagar}>
            Apagar a última ({emKm(atual)})
          </Button>
        )}
        {erro && <Alert severity="error">{erro}</Alert>}
      </Stack>
    </Modal>
  );
}

function ApagarKm({ veiculo, ultima, onClose, onSalvo }: Readonly<DialogoProps & { ultima: QuilometragemRegistrada }>) {
  const { ocupado, erro, gravar } = useGravacao(() => onSalvo('Quilometragem apagada.'));
  return (
    <ConfirmDialog
      open
      title="Apagar quilometragem"
      description={`Apagar ${emKm(ultima.km)}? Volta a valer o registro anterior, se houver.`}
      confirmLabel="Apagar"
      destructive
      loading={ocupado}
      error={erro}
      onConfirm={() => gravar(veiculosService.apagarQuilometragem(veiculo.id, ultima.id))}
      onClose={onClose}
    />
  );
}

interface QuilometragemProps {
  veiculo: Veiculo;
  aoMudar: (mensagem: string) => void;
}

export function Quilometragem({ veiculo, aoMudar }: Readonly<QuilometragemProps>) {
  const [aberto, setAberto] = useState<'atualizar' | 'apagar' | null>(null);
  const ultima = veiculo.quilometragem;
  const dialogo = {
    veiculo,
    onClose: () => setAberto(null),
    onSalvo: (mensagem: string) => {
      setAberto(null);
      aoMudar(mensagem);
    },
  };

  return (
    <Stack
      component="section"
      aria-label={`Quilometragem de ${veiculo.apelido}`}
      direction="row"
      spacing={1}
      useFlexGap
      sx={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}
    >
      <Typography variant="body2">{textoDaQuilometragem(ultima)}</Typography>
      <Button size="small" startIcon={<SpeedOutlinedIcon />} onClick={() => setAberto('atualizar')}>
        Atualizar km
      </Button>
      {aberto === 'atualizar' && <AtualizarKm {...dialogo} onApagar={() => setAberto('apagar')} />}
      {aberto === 'apagar' && ultima && <ApagarKm {...dialogo} ultima={ultima} />}
    </Stack>
  );
}
