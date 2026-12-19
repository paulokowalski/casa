import { Button, Stack, TextField } from '@mui/material';
import { Modal } from '../../components/ui/Modal';
import { AcoesDoDialogo } from '../../components/ui/AcoesDoDialogo';
import { hojeISO } from './formato';
import { edicaoJaRegistrada, tituloDaEdicao, type Edicao, type FormVacina } from './vacinas';

export function RegistroDaVacina({
  edicao,
  form,
  mudar,
  nascimento,
  ocupado,
  salvar,
  desfazer,
  fechar,
}: Readonly<{
  edicao: Edicao | null;
  form: FormVacina;
  mudar: (campo: keyof FormVacina, valor: string) => void;
  nascimento: string;
  ocupado: boolean;
  salvar: () => void;
  desfazer: () => void;
  fechar: () => void;
}>) {
  const ehExtra = edicao?.tipo === 'extra';
  return (
    <Modal
      open={edicao !== null}
      onClose={() => !ocupado && fechar()}
      maxWidth="xs"
      title={tituloDaEdicao(edicao)}
      actions={
        <>
          {edicaoJaRegistrada(edicao) && (
            <Button color="error" onClick={desfazer} disabled={ocupado} sx={{ mr: 'auto' }}>
              Desfazer
            </Button>
          )}
          <AcoesDoDialogo
            onCancelar={fechar}
            onClick={salvar}
            disabled={ehExtra && !form.nome.trim()}
            ocupado={ocupado}
          >
            Salvar
          </AcoesDoDialogo>
        </>
      }
    >
      <Stack spacing={2}>
        {ehExtra && (
          <TextField
            label="Vacina"
            value={form.nome}
            onChange={(e) => mudar('nome', e.target.value)}
            slotProps={{ htmlInput: { maxLength: 80 } }}
          />
        )}
        <TextField
          label="Data da aplicação"
          type="date"
          value={form.data}
          onChange={(e) => mudar('data', e.target.value)}
          slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: nascimento, max: hojeISO() } }}
        />
        <TextField
          label="Lote (opcional)"
          value={form.lote}
          onChange={(e) => mudar('lote', e.target.value)}
          slotProps={{ htmlInput: { maxLength: 40 } }}
        />
        <TextField
          label="Local (opcional)"
          value={form.local}
          onChange={(e) => mudar('local', e.target.value)}
          placeholder="UBS, clínica..."
          slotProps={{ htmlInput: { maxLength: 80 } }}
        />
      </Stack>
    </Modal>
  );
}
