import { Box, ButtonBase, Typography } from '@mui/material';
import { Dica } from '../../../components/ui/Dica';
import type { FaturaDoCartao } from '../../../types/cartoes';
import { palette, surface } from '../../../styles/tokens';
import { formatCurrency, MONTHS_SHORT_PT } from '../../../utils/format';
import { Grade } from '../../../components/ui/Grade';
import { chave, chaveAtual, ALTURA_BARRAS } from './apoio';
import { alturaDaBarra, dicaDaBarra, maiorFatura, tomDaBarra, type TomDaBarra } from './barrasDasFaturas';

const COR_DA_BARRA: Record<TomDaBarra, string> = {
  escolhida: palette.brand[600],
  paga: palette.success[200],
  aberta: palette.brand[200],
  vazia: palette.gray[200],
};

export function Barras({
  faturas,
  ano,
  mes,
  onEscolher,
}: Readonly<{ faturas: FaturaDoCartao[]; ano: number; mes: number; onEscolher: (mes: number) => void }>) {
  const maior = maiorFatura(faturas);
  return (
    <Grade
      role="list"
      aria-label={`Faturas por mês de ${ano}`}
      colunas={12}
      sx={{ gap: { xs: 0.25, sm: 0.75 }, mt: 2 }}
    >
      {MONTHS_SHORT_PT.map((rotulo, i) => {
        const m = i + 1;
        const f = faturas.find((x) => x.mes === m);
        const escolhido = m === mes;
        const atual = chave(ano, m) === chaveAtual();
        const altura = alturaDaBarra(f, maior);
        const dica = dicaDaBarra(f, m, ano);
        const cor = COR_DA_BARRA[tomDaBarra(f, escolhido)];
        return (
          <Box role="listitem" key={rotulo} sx={{ minWidth: 0 }}>
            <Dica title={dica} arrow>
              <span>
                <ButtonBase
                  disabled={!f}
                  onClick={() => onEscolher(m)}
                  aria-label={dica}
                  aria-pressed={escolhido}
                  sx={{
                    width: '100%',
                    height: ALTURA_BARRAS + 64,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'flex-end',
                    gap: 0.75,
                    borderRadius: 2,
                    pb: 0.75,
                    bgcolor: escolhido ? surface.paper : 'transparent',
                    transition: 'background-color 160ms',
                    '&:hover': { bgcolor: escolhido ? surface.paper : surface.subtle },
                    '&:hover .barra': f && !escolhido ? { bgcolor: palette.brand[300] } : {},
                  }}
                >
                  <Typography
                    variant="caption"
                    sx={{
                      display: { xs: 'none', sm: 'block' },
                      visibility: escolhido && f ? 'visible' : 'hidden',
                      fontWeight: 600,
                      fontSize: '0.6875rem',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {f ? formatCurrency(f.total, true) : '-'}
                  </Typography>
                  <Box
                    className="barra"
                    sx={{
                      width: '62%',
                      maxWidth: 36,
                      height: altura,
                      borderRadius: '4px 4px 0 0',
                      bgcolor: cor,
                      transition: 'height 400ms ease, background-color 160ms',
                    }}
                  />
                  <Typography
                    variant="caption"
                    sx={{
                      color: escolhido ? 'text.primary' : 'text.secondary',
                      fontWeight: escolhido ? 600 : 400,
                      fontSize: { xs: '0.625rem', sm: '0.75rem' },
                    }}
                  >
                    {rotulo}
                  </Typography>
                  <Box
                    aria-hidden="true"
                    sx={{
                      width: 5,
                      height: 5,
                      borderRadius: '50%',
                      bgcolor: atual ? palette.success[500] : 'transparent',
                    }}
                  />
                </ButtonBase>
              </span>
            </Dica>
          </Box>
        );
      })}
    </Grade>
  );
}
