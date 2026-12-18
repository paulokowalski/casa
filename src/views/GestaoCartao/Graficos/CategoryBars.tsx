import { Box, ButtonBase, Typography, Stack } from '@mui/material';
import { TrendPill } from '../../../components/ui/StatusPill';
import { palette } from '../../../styles/tokens';
import { capitalize, formatCurrency } from '../../../utils/format';

export interface CategoryBarItem {
  nome: string;
  valor: number;
  delta?: number | null;
}

interface CategoryBarsProps {
  itens: CategoryBarItem[];
  selecionada?: string | null;
  onSelecionar?: (nome: string | null) => void;
  max?: number;
}

export function CategoryBars({ itens, selecionada, onSelecionar, max = 8 }: Readonly<CategoryBarsProps>) {
  const visiveis = itens.filter((i) => i.valor > 0).slice(0, max);
  const maior = Math.max(1, ...visiveis.map((i) => i.valor));

  return (
    <Stack component="ul" spacing={0.5} sx={{ listStyle: 'none', m: 0, p: 0 }}>
      {visiveis.map((item) => {
        const ativa = selecionada === item.nome;
        const apagada = Boolean(selecionada) && !ativa;
        return (
          <li key={item.nome}>
            <ButtonBase
              onClick={onSelecionar ? () => onSelecionar(ativa ? null : item.nome) : undefined}
              disabled={!onSelecionar}
              aria-pressed={onSelecionar ? ativa : undefined}
              sx={{
                width: '100%',
                display: 'block',
                textAlign: 'left',
                borderRadius: 2,
                px: 1,
                py: 0.75,
                mx: -1,
                boxSizing: 'content-box',
                bgcolor: ativa ? palette.brand[50] : 'transparent',
                opacity: apagada ? 0.5 : 1,
                '&:hover': { bgcolor: onSelecionar ? palette.gray[50] : 'transparent' },
                '&.Mui-focusVisible': { outline: `2px solid ${palette.brand[300]}` },
              }}
            >
              <Stack
                direction="row"
                spacing={1}
                sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 0.75 }}
              >
                <Typography variant="body2" color="text.primary" sx={{ fontWeight: 500 }} noWrap>
                  {capitalize(item.nome)}
                </Typography>
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexShrink: 0 }}>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {formatCurrency(item.valor, true)}
                  </Typography>
                  {item.delta !== undefined && (
                    <TrendPill value={item.delta} positiveIsGood={false} neutralBelow={0.05} />
                  )}
                </Stack>
              </Stack>
              <Box
                sx={{ height: 8, borderRadius: 99, bgcolor: palette.gray[100], overflow: 'hidden' }}
                aria-hidden="true"
              >
                <Box
                  sx={{
                    width: `${(item.valor / maior) * 100}%`,
                    height: '100%',
                    borderRadius: 99,
                    bgcolor: palette.brand[600],
                  }}
                />
              </Box>
            </ButtonBase>
          </li>
        );
      })}
    </Stack>
  );
}
