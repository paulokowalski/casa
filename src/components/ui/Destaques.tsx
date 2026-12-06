import { Box, ButtonBase, Typography, Stack } from '@mui/material';
import type { Tone } from '../../styles/tokens';
import { SectionCard } from './SectionCard';
import { StatusPill } from './StatusPill';

export interface Destaque {
  /** id do elemento da página que mostra o item; o clique rola até ele. */
  alvo: string;
  nome: string;
  situacao: string;
  tom: Tone;
}

/**
 * Resumo do topo das telas com muitos cartões (Preços, Passagens): só o que vale olhar agora, com um clique para
 * chegar no cartão. Some quando não há nada a destacar.
 */
export function Destaques({ itens, titulo = 'Vale olhar agora' }: Readonly<{ itens: Destaque[]; titulo?: string }>) {
  if (itens.length === 0) return null;
  return (
    <SectionCard title={titulo} aria-label={titulo}>
      <Stack component="ul" spacing={0.5} sx={{ listStyle: 'none', m: 0, p: 0 }}>
        {itens.map((i) => (
          <Box component="li" key={i.alvo}>
            <ButtonBase
              onClick={() => document.getElementById(i.alvo)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
              sx={{
                width: '100%',
                justifyContent: 'space-between',
                gap: 1.5,
                px: 1,
                py: 0.75,
                borderRadius: 1,
                textAlign: 'left',
                '&:hover': { bgcolor: 'action.hover' },
              }}
            >
              <Typography variant="body2" sx={{ fontWeight: 600, minWidth: 0 }} noWrap>
                {i.nome}
              </Typography>
              <StatusPill size="sm" tone={i.tom}>
                {i.situacao}
              </StatusPill>
            </ButtonBase>
          </Box>
        ))}
      </Stack>
    </SectionCard>
  );
}
