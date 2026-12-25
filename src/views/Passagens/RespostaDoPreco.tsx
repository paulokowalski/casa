import { Stack, Typography } from '@mui/material';
import { StatusPill } from '../../components/ui/StatusPill';
import { diasAte } from '../../lib/avisos/comum';
import type { RotaPassagem } from '../../types/passagens';
import { RESPOSTAS, fraseDaResposta, respostaDaRota } from './respostaDaRota';

export function RespostaDoPreco({ rota, agora }: Readonly<{ rota: RotaPassagem; agora: number | null }>) {
  const resposta = respostaDaRota(rota, agora);
  if (resposta === null || agora === null) return null;
  const { rotulo, tom } = RESPOSTAS[resposta];
  const diasAteAIda = rota.primeiraIda ? diasAte(rota.primeiraIda) : null;
  return (
    <Stack
      component="section"
      aria-label="Vale comprar agora?"
      direction={{ xs: 'column', sm: 'row' }}
      spacing={1}
      sx={{ alignItems: { xs: 'flex-start', sm: 'center' } }}
    >
      <StatusPill tone={tom}>{rotulo}</StatusPill>
      <Typography variant="body2">{fraseDaResposta(agora, rota.trintaDias, diasAteAIda)}</Typography>
    </Stack>
  );
}
