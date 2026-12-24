import { Fragment } from 'react';
import { Box, Stack, Typography } from '@mui/material';
import { MONTHS_PT } from '../../utils/format';
import type { ItemAgenda } from '../../types/agenda';
import { CartaoDoItem } from './CartaoDoItem';
import { textoDoVazio } from './filtroDaAgenda';
import { DIAS_SEMANA, posicaoDoAgora, programacao, resumoDoItem } from './calendario';

interface VistaProgramacaoProps {
  dias: string[];
  hoje: string;
  minutosAgora: number;
  porDia: ReadonlyMap<string, ItemAgenda[]>;
  diasComOcultos: ReadonlySet<string>;
  aoAbrir: (i: ItemAgenda) => void;
}

function LinhaDoAgora() {
  return (
    <Box
      aria-hidden
      sx={{
        position: 'relative',
        height: 2,
        my: 0.75,
        bgcolor: 'error.main',
        '&::before': {
          content: '""',
          position: 'absolute',
          left: -5,
          top: -4,
          width: 10,
          height: 10,
          borderRadius: '50%',
          bgcolor: 'error.main',
        },
      }}
    />
  );
}

export function VistaProgramacao({
  dias,
  hoje,
  minutosAgora,
  porDia,
  diasComOcultos,
  aoAbrir,
}: Readonly<VistaProgramacaoProps>) {
  const grupos = programacao(porDia, dias, hoje);
  return (
    <Box component="section" aria-label="Programação">
      {grupos.map((g, k) => {
        const mes = g.data.slice(0, 7);
        const novoMes = k === 0 || grupos[k - 1].data.slice(0, 7) !== mes;
        const ehHoje = g.data === hoje;
        const agora = ehHoje ? posicaoDoAgora(g.itens, minutosAgora) : -1;
        const [a, m, d] = g.data.split('-').map(Number);
        return (
          <Fragment key={g.data}>
            {novoMes && (
              <Typography
                component="h3"
                variant="subtitle2"
                color="text.secondary"
                sx={{ mt: k ? 2.5 : 0, mb: 1, ml: { xs: 7, sm: 8 }, '&::first-letter': { textTransform: 'uppercase' } }}
              >
                {MONTHS_PT[m - 1]} de {a}
              </Typography>
            )}
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '48px minmax(0, 1fr)', sm: '56px minmax(0, 1fr)' },
                gap: 1,
                py: 0.75,
              }}
            >
              <Box sx={{ textAlign: 'center' }}>
                <Typography
                  variant="caption"
                  sx={{
                    display: 'block',
                    fontWeight: 700,
                    textTransform: 'capitalize',
                    color: ehHoje ? 'primary.main' : 'text.secondary',
                  }}
                >
                  {DIAS_SEMANA[new Date(a, m - 1, d).getDay()]}
                </Typography>
                <Box
                  sx={{
                    display: 'inline-grid',
                    placeItems: 'center',
                    width: 34,
                    height: 34,
                    borderRadius: '50%',
                    fontSize: '1.15rem',
                    ...(ehHoje && { bgcolor: 'primary.main', color: 'primary.contrastText', fontWeight: 700 }),
                  }}
                >
                  {d}
                </Box>
              </Box>
              <Stack spacing={0.75} sx={{ minWidth: 0, pt: 0.5 }}>
                {g.itens.length === 0 && (
                  <Typography variant="body2" color="text.secondary" sx={{ pt: 1 }}>
                    {textoDoVazio('hoje', diasComOcultos.has(hoje))}
                  </Typography>
                )}
                {g.itens.map((i, n) => (
                  <Fragment key={i.chave}>
                    {n === agora && <LinhaDoAgora />}
                    <CartaoDoItem item={i} resumo={resumoDoItem(i)} aoAbrir={aoAbrir} />
                  </Fragment>
                ))}
                {agora === g.itens.length && g.itens.length > 0 && <LinhaDoAgora />}
              </Stack>
            </Box>
          </Fragment>
        );
      })}
      {grupos.length === 0 && (
        <Typography variant="body2" color="text.secondary">
          {textoDoVazio('neste período', diasComOcultos.size > 0)}
        </Typography>
      )}
    </Box>
  );
}
