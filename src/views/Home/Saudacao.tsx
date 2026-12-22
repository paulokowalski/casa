import type { ReactNode } from 'react';
import { Box, Typography, Stack } from '@mui/material';
import { animacao, tones } from '../../styles/tokens';
import { PRIORIDADE } from '../../lib/prioridadeDosAvisos';
import type { InsightDia } from '../../types/avisos';

function saudacao(hora: number) {
  if (hora < 12) return 'Bom dia';
  if (hora < 18) return 'Boa tarde';
  return 'Boa noite';
}

function fala(avisos: InsightDia[], carregando: boolean, hora: number): { cor: string; texto: string } {
  if (carregando && avisos.length === 0) return { cor: tones.neutral.solid, texto: 'Juntando as novidades da casa…' };
  const urgentes = avisos.filter((a) => a.prioridade === PRIORIDADE.urgente);
  if (urgentes.length > 0) {
    const resto = urgentes.length > 1 ? ` E mais ${urgentes.length - 1} pedindo atenção.` : '';
    return { cor: tones.error.solid, texto: `${urgentes[0].titulo}.${resto}` };
  }
  const conquista = avisos.find((a) => a.tom === 'bom' && a.icone === 'trofeu');
  if (conquista) return { cor: tones.success.solid, texto: `${conquista.titulo}!` };
  if (avisos.length > 0) return { cor: tones.brand.solid, texto: `${avisos[0].titulo}.` };
  if (hora >= 22 || hora < 6) return { cor: tones.neutral.solid, texto: 'Tudo em dia por aqui. Boa noite!' };
  return { cor: tones.brand.solid, texto: 'Tudo em dia por aqui. Nada pedindo atenção hoje.' };
}

interface SaudacaoProps {
  nome?: string;
  data: string;
  avisos: InsightDia[];
  carregando: boolean;
  acoes?: ReactNode;
}

export function Saudacao({ nome, data, avisos, carregando, acoes }: Readonly<SaudacaoProps>) {
  const hora = new Date().getHours();
  const { cor, texto } = fala(avisos, carregando, hora);
  return (
    <Stack
      component="header"
      direction="row"
      spacing={2}
      sx={{ alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', animation: animacao.entrada }}
    >
      <Box sx={{ minWidth: 0 }}>
        <Typography component="h1" variant="h1">
          {saudacao(hora)}
          {nome ? `, ${nome}` : ''}
        </Typography>
        <Typography
          color="text.secondary"
          sx={{ fontSize: '0.9375rem', '&::first-letter': { textTransform: 'uppercase' } }}
        >
          {data}
        </Typography>
        <Stack key={texto} direction="row" spacing={1} aria-live="polite" sx={{ mt: 1, animation: animacao.entrada }}>
          <Box
            aria-hidden="true"
            sx={{ width: 8, height: 8, mt: '7px', borderRadius: '50%', flexShrink: 0, bgcolor: cor }}
          />
          <Typography sx={{ fontSize: '0.9375rem', fontWeight: 500 }}>{texto}</Typography>
        </Stack>
      </Box>
      {acoes}
    </Stack>
  );
}
