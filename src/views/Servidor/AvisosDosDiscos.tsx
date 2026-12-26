import { Alert, Stack } from '@mui/material';
import type { AvisoDeDisco } from './discosDoServidor';

export function AvisosDosDiscos({ avisos }: Readonly<{ avisos: AvisoDeDisco[] }>) {
  if (avisos.length === 0) return null;
  return (
    <Stack spacing={1}>
      {avisos.map((a) => (
        <Alert key={a.texto} severity={a.gravidade}>
          {a.texto}
        </Alert>
      ))}
    </Stack>
  );
}
