import { Stack, Typography } from '@mui/material';
import { RESPOSTAS, fraseDaResposta, valeComprar, type Comparacao } from '../../lib/valeComprar';
import { StatusPill } from '../ui/StatusPill';

interface ValeComprarProps extends Comparacao {
  agora: number | null;
  formatar: (valor: number) => string;
  complemento?: string | null;
}

export function ValeComprar({ precoAlvo, trintaDias, agora, formatar, complemento }: Readonly<ValeComprarProps>) {
  const resposta = valeComprar({ precoAlvo, trintaDias }, agora);
  if (resposta === null || agora === null) return null;
  const { rotulo, tom } = RESPOSTAS[resposta];
  const frase = fraseDaResposta(agora, trintaDias, formatar);
  return (
    <Stack
      component="section"
      aria-label="Vale comprar agora?"
      direction={{ xs: 'column', sm: 'row' }}
      spacing={1}
      sx={{ alignItems: { xs: 'flex-start', sm: 'center' } }}
    >
      <StatusPill tone={tom}>{rotulo}</StatusPill>
      <Typography variant="body2">{complemento ? `${frase} ${complemento}` : frase}</Typography>
    </Stack>
  );
}
