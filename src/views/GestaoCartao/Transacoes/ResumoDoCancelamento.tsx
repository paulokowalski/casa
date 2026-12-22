import { Box, Typography, Stack } from '@mui/material';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import { palette, tones } from '../../../styles/tokens';
import { formatCurrency } from '../../../utils/format';
import { LinhaResumo } from './LinhaResumo';
import { Forte } from '../../../components/ui/Forte';
import {
  custoReal,
  parteMantida,
  textoDasParcelas,
  textoDasRemovidas,
  textoDosMesesLivres,
} from './textosDoCancelamento';

interface ResumoDoCancelamentoProps {
  primeira: number | null;
  valorParcela: number;
  valorOriginal: number;
  valorPago: number;
  valorRemovido: number;
  totalOriginal: number;
  pagas: number;
  comEstorno: boolean;
  valorEstornoNum: number;
}

export function ResumoDoCancelamento(p: Readonly<ResumoDoCancelamentoProps>) {
  const removidas = p.totalOriginal - p.pagas;
  return (
    <Stack
      component="aside"
      aria-label="Resumo do cancelamento"
      spacing={2}
      sx={{ bgcolor: 'grey.50', borderLeft: { md: 1 }, borderTop: { xs: 1, md: 0 }, borderColor: 'divider', p: 3 }}
    >
      <Typography variant="h6" component="h3">
        Resumo
      </Typography>
      <Stack spacing={1} sx={{ bgcolor: 'background.paper', border: 1, borderColor: 'divider', borderRadius: 2, p: 2 }}>
        <LinhaResumo
          rotulo="Original"
          valor={textoDasParcelas(p.totalOriginal, p.valorParcela, p.valorOriginal)}
          riscado
        />
        <LinhaResumo rotulo="Depois" valor={textoDasParcelas(p.pagas, p.valorParcela, p.valorPago)} forte />
        <LinhaResumo rotulo="Parcelas removidas" valor={textoDasRemovidas(p.primeira, p.pagas, p.totalOriginal)} />
        {p.comEstorno && p.valorEstornoNum > 0 && (
          <LinhaResumo rotulo="Estorno" valor={`− ${formatCurrency(p.valorEstornoNum)}`} cor={tones.success.fg} />
        )}
        <Box sx={{ borderTop: 1, borderColor: 'divider', pt: 1 }}>
          <LinhaResumo
            rotulo="Custo real da compra"
            valor={formatCurrency(custoReal(p.valorPago, p.comEstorno, p.valorEstornoNum))}
            forte
          />
        </Box>
      </Stack>
      <Box sx={{ bgcolor: tones.success.bg, border: 1, borderColor: tones.success.border, borderRadius: 2, p: 2 }}>
        <Typography variant="caption" sx={{ color: tones.success.fg }}>
          {textoDosMesesLivres(removidas)}
        </Typography>
        <Typography sx={{ fontSize: '1.375rem', fontWeight: 700, color: tones.success.fg }}>
          {formatCurrency(p.valorRemovido)}
        </Typography>
        <Box sx={{ mt: 1, height: 6, borderRadius: 99, bgcolor: palette.gray[200], overflow: 'hidden' }}>
          <Box sx={{ width: parteMantida(p.pagas, p.totalOriginal), height: '100%', bgcolor: tones.success.solid }} />
        </Box>
      </Box>
      <Stack direction="row" spacing={1} sx={{ fontSize: 12, color: 'text.secondary' }}>
        <InfoOutlinedIcon sx={{ fontSize: 16, mt: '1px' }} />
        <span>
          A compra passa a aparecer como{' '}
          <Forte cor={tones.error.fg}>
            CANCELADA {p.pagas}/{p.totalOriginal}
          </Forte>{' '}
          na tabela. Dá para reverter quando quiser.
        </span>
      </Stack>
    </Stack>
  );
}
