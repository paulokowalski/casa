import { useState, type ChangeEvent } from 'react';
import { Button, CircularProgress, MenuItem, Stack, TextField } from '@mui/material';
import { Modal } from '../../components/ui/Modal';
import { AvisoErro } from '../../components/ui/AvisoErro';
import { agendaService } from '../../services/agenda';
import type { AlertaAgenda, CompromissoInput } from '../../types/agenda';
import { ROTULO_ALERTA } from './calendario';

export type Edicao = { id: string | null; dados: CompromissoInput };

const PRECISA_HORA: AlertaAgenda[] = ['NA_HORA', 'UMA_HORA_ANTES'];

export function CompromissoDialog({
  edicao,
  onFechar,
  onSalvo,
}: Readonly<{ edicao: Edicao | null; onFechar: () => void; onSalvo: (data: string) => void }>) {
  return (
    <Modal open={edicao !== null} onClose={onFechar} title={edicao?.id ? 'Editar compromisso' : 'Marcar compromisso'}>
      {edicao && (
        <Formulario key={edicao.id ?? edicao.dados.data} edicao={edicao} onFechar={onFechar} onSalvo={onSalvo} />
      )}
    </Modal>
  );
}

function Formulario({
  edicao,
  onFechar,
  onSalvo,
}: Readonly<{ edicao: Edicao; onFechar: () => void; onSalvo: (data: string) => void }>) {
  const [d, setD] = useState<CompromissoInput>(edicao.dados);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const faltaHora = !d.hora && PRECISA_HORA.includes(d.alerta);
  const pode = !!d.data && d.titulo.trim().length > 0 && !faltaHora && !ocupado;
  const campo = (k: keyof CompromissoInput) => (e: ChangeEvent<HTMLInputElement>) =>
    setD((x) => ({ ...x, [k]: e.target.value === '' && k !== 'titulo' ? null : e.target.value }));

  async function salvar() {
    setOcupado(true);
    setErro(null);
    try {
      const salvo = edicao.id ? await agendaService.atualizar(edicao.id, d) : await agendaService.criar(d);
      onSalvo(salvo.data);
    } catch (e) {
      setErro((e as Error).message);
    } finally {
      setOcupado(false);
    }
  }

  return (
    <Stack spacing={2} sx={{ pt: 0.5 }}>
      <TextField
        label="O que é"
        placeholder="Dentista, reunião, renovar documento..."
        value={d.titulo}
        onChange={campo('titulo')}
        required
        autoFocus
        slotProps={{ htmlInput: { maxLength: 100 } }}
      />
      <Stack direction="row" spacing={2}>
        <TextField
          label="Data"
          type="date"
          value={d.data}
          onChange={campo('data')}
          required
          fullWidth
          slotProps={{ inputLabel: { shrink: true } }}
        />
        <TextField
          label="Hora"
          type="time"
          value={d.hora ?? ''}
          onChange={campo('hora')}
          fullWidth
          error={faltaHora}
          helperText={faltaHora ? 'Informe a hora para esse alerta' : 'Opcional'}
          slotProps={{ inputLabel: { shrink: true } }}
        />
      </Stack>
      <TextField
        select
        label="Alerta no Telegram"
        value={d.alerta}
        onChange={(e) => setD((x) => ({ ...x, alerta: e.target.value as AlertaAgenda }))}
      >
        {(Object.keys(ROTULO_ALERTA) as AlertaAgenda[]).map((a) => (
          <MenuItem key={a} value={a}>
            {ROTULO_ALERTA[a]}
          </MenuItem>
        ))}
      </TextField>
      <TextField
        label="Local"
        value={d.local ?? ''}
        onChange={campo('local')}
        slotProps={{ htmlInput: { maxLength: 120 } }}
      />
      <TextField
        label="Observação"
        value={d.observacao ?? ''}
        onChange={campo('observacao')}
        multiline
        minRows={2}
        helperText="Não vai no alerta do Telegram"
        slotProps={{ htmlInput: { maxLength: 1000 } }}
      />
      {erro && <AvisoErro mensagem={erro} />}
      <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
        <Button onClick={onFechar} disabled={ocupado}>
          Cancelar
        </Button>
        <Button
          variant="contained"
          onClick={salvar}
          disabled={!pode}
          startIcon={ocupado ? <CircularProgress size={16} color="inherit" /> : undefined}
        >
          {edicao.id ? 'Salvar' : 'Marcar'}
        </Button>
      </Stack>
    </Stack>
  );
}
