import { useState } from 'react';
import { Alert, Stack, TextField } from '@mui/material';
import { AcoesDoDialogo } from '../../../components/ui/AcoesDoDialogo';
import { Modal } from '../../../components/ui/Modal';
import { crescimentoApi } from '../../../services/crescimento';
import { mensagemDoErro } from '../../../utils/erros';
import { Grade } from '../../../components/ui/Grade';
import { hojeISO } from '../formato';
import { corpoDaConsulta, formDaConsulta, podeSalvarConsulta, type FormDaConsulta } from './consultas';
import type { ConsultaMarcada } from '../../../types/crescimento';

export function DialogoDaConsulta({
  criancaId,
  consulta,
  fechar,
  salvou,
}: Readonly<{
  criancaId: string;
  consulta: ConsultaMarcada | null;
  fechar: () => void;
  salvou: (mensagem: string) => void;
}>) {
  const [form, setForm] = useState<FormDaConsulta>(() => formDaConsulta(consulta));
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const mudar = (campo: keyof FormDaConsulta, valor: string) => setForm((atual) => ({ ...atual, [campo]: valor }));

  async function salvar() {
    setOcupado(true);
    setErro(null);
    try {
      const corpo = corpoDaConsulta(form);
      if (consulta) await crescimentoApi.remarcarConsulta(criancaId, consulta.id, corpo);
      else await crescimentoApi.marcarConsulta(criancaId, corpo);
      salvou(consulta ? 'Consulta remarcada' : 'Consulta marcada');
    } catch (e) {
      setErro(mensagemDoErro(e));
      setOcupado(false);
    }
  }

  return (
    <Modal
      open
      onClose={() => !ocupado && fechar()}
      maxWidth="xs"
      title={consulta ? 'Remarcar consulta' : 'Marcar consulta'}
      actions={
        <AcoesDoDialogo
          onCancelar={fechar}
          onClick={salvar}
          disabled={!podeSalvarConsulta(form, hojeISO())}
          ocupado={ocupado}
        >
          Salvar
        </AcoesDoDialogo>
      }
    >
      <Stack spacing={2}>
        <Grade colunas={2} sx={{ gap: 1 }}>
          <TextField
            label="Data"
            type="date"
            value={form.data}
            onChange={(e) => mudar('data', e.target.value)}
            slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: hojeISO() } }}
          />
          <TextField
            label="Hora (opcional)"
            type="time"
            value={form.hora}
            onChange={(e) => mudar('hora', e.target.value)}
            slotProps={{ inputLabel: { shrink: true } }}
          />
        </Grade>
        <TextField
          label="Profissional ou local (opcional)"
          value={form.profissional}
          onChange={(e) => mudar('profissional', e.target.value)}
          slotProps={{ htmlInput: { maxLength: 80 } }}
        />
        {erro && <Alert severity="error">{erro}</Alert>}
      </Stack>
    </Modal>
  );
}
