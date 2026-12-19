import type { RefObject } from 'react';
import { Alert, Box, Stack, TextField, Typography } from '@mui/material';
import { SeletorFotos } from './SeletorFotos';
import { AVISO_NUMERO, hojeISO, numeroInvalido } from './formato';
import { avisoDaDataPrevista, ehMesversario, ehMomentoEspecial, type FormDoLugar } from './albumDialog';
import type { Crianca, Foto, Lugar } from '../../types/crescimento';

export type MudarCampoDoLugar = (campo: keyof FormDoLugar, valor: string) => void;

export function CamposDoLugar({
  crianca,
  lugar,
  form,
  mudar,
  fotos,
  setFotos,
  novas,
  setEnviandoFotos,
  erro,
}: Readonly<{
  crianca: Crianca;
  lugar: Lugar | null;
  form: FormDoLugar;
  mudar: MudarCampoDoLugar;
  fotos: Foto[];
  setFotos: (fotos: Foto[]) => void;
  novas: RefObject<Set<string>>;
  setEnviandoFotos: (enviando: boolean) => void;
  erro: string | null;
}>) {
  const mesversario = ehMesversario(lugar);
  const pesoInvalido = mesversario && numeroInvalido(form.peso);
  const aviso = avisoDaDataPrevista(lugar);
  const bloqueado = !crianca.podeEditar;
  return (
    <Stack spacing={2}>
      {aviso && (
        <Typography variant="body2" color="text.secondary">
          {aviso}
        </Typography>
      )}
      {ehMomentoEspecial(lugar) && (
        <TextField
          label="Nome do momento"
          placeholder="Batizado, primeira praia..."
          value={form.titulo}
          onChange={(e) => mudar('titulo', e.target.value)}
          slotProps={{ htmlInput: { maxLength: 50 } }}
          disabled={bloqueado}
          autoFocus={!lugar}
        />
      )}
      <SeletorFotos
        criancaId={crianca.id}
        fotos={fotos}
        onChange={setFotos}
        novas={novas}
        comCapa
        onEnviando={setEnviandoFotos}
      />
      <Box sx={{ display: 'grid', gridTemplateColumns: mesversario ? '1fr 1fr' : '1fr', gap: 1 }}>
        <TextField
          label="Data"
          type="date"
          value={form.data}
          onChange={(e) => mudar('data', e.target.value)}
          disabled={bloqueado}
          slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: crianca.nascimento, max: hojeISO() } }}
        />
        {mesversario && (
          <TextField
            label="Peso no dia (kg)"
            value={form.peso}
            onChange={(e) => mudar('peso', e.target.value)}
            disabled={bloqueado}
            error={pesoInvalido}
            helperText={pesoInvalido ? AVISO_NUMERO : undefined}
            slotProps={{ htmlInput: { inputMode: 'decimal' } }}
          />
        )}
      </Box>
      <TextField
        label="Legenda"
        value={form.legenda}
        onChange={(e) => mudar('legenda', e.target.value)}
        multiline
        minRows={2}
        disabled={bloqueado}
        slotProps={{ htmlInput: { maxLength: 3000 } }}
      />
      {erro && <Alert severity="error">{erro}</Alert>}
    </Stack>
  );
}
