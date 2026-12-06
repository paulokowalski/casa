import type { ReactNode } from 'react';
import { Box, Typography, useMediaQuery, useTheme, Stack } from '@mui/material';
import { Tijolo, type Humor } from '../../components/ui/Tijolo';
import { animacao, palette, surface } from '../../styles/tokens';
import { PRIORIDADE } from './avisos';
import type { InsightDia } from './useDashboardData';

function saudacao(hora: number) {
  if (hora < 12) return 'Bom dia';
  if (hora < 18) return 'Boa tarde';
  return 'Boa noite';
}

function fala(avisos: InsightDia[], carregando: boolean, hora: number): { humor: Humor; texto: string } {
  if (carregando && avisos.length === 0) return { humor: 'pensando', texto: 'Juntando as novidades da casa…' };
  const urgentes = avisos.filter((a) => a.prioridade === PRIORIDADE.urgente);
  if (urgentes.length > 0) {
    const resto = urgentes.length > 1 ? ` E mais ${urgentes.length - 1} pedindo atenção.` : '';
    return { humor: 'preocupado', texto: `${urgentes[0].titulo}.${resto}` };
  }
  const conquista = avisos.find((a) => a.tom === 'bom' && a.icone === 'trofeu');
  if (conquista) return { humor: 'comemorando', texto: `${conquista.titulo}!` };
  if (avisos.length > 0) return { humor: 'feliz', texto: `${avisos[0].titulo}.` };
  if (hora >= 22 || hora < 6) return { humor: 'dormindo', texto: 'Tudo em dia por aqui. Boa noite!' };
  return { humor: 'feliz', texto: 'Tudo em dia por aqui. Nada pedindo atenção hoje.' };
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
  const { humor, texto } = fala(avisos, carregando, hora);
  const celular = useMediaQuery(useTheme().breakpoints.down('sm'));
  return (
    <Box
      component="header"
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: { xs: 2, md: 3 },
        flexWrap: 'wrap',
        p: { xs: 2, md: 3 },
        borderRadius: 6,
        bgcolor: surface.paper,
        border: `1px solid ${surface.border}`,
        animation: animacao.entrada,
      }}
    >
      <Tijolo humor={humor} tamanho={celular ? 72 : 104} />
      <Stack spacing={1} sx={{ flex: '1 1 200px', minWidth: 0 }}>
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
            fontSize: '0.75rem',
            '&::first-letter': { textTransform: 'uppercase' },
          }}
        >
          {data}
        </Typography>
        <Typography component="h1" variant="h1" sx={{ fontSize: { xs: '1.75rem', md: '2.5rem' }, lineHeight: 1.05 }}>
          {saudacao(hora)}
          {nome ? `, ${nome}` : ''}!
        </Typography>
        <Box
          key={texto}
          aria-live="polite"
          sx={{
            alignSelf: 'flex-start',
            maxWidth: 620,
            px: 2,
            py: 1.25,
            borderRadius: '18px 18px 18px 6px',
            bgcolor: palette.sidebar.active,
            border: `1px solid ${palette.brand[200]}`,
            color: palette.gray[800],
            fontSize: '0.9375rem',
            lineHeight: 1.5,
            animation: animacao.entrada,
          }}
        >
          {texto}
        </Box>
      </Stack>
      {acoes && (
        <Stack direction="row" spacing={1} sx={{ alignSelf: 'flex-start' }}>
          {acoes}
        </Stack>
      )}
    </Box>
  );
}
