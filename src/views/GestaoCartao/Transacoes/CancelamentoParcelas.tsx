import { Box, Checkbox, FormControlLabel, IconButton, TextField, Typography, Stack } from '@mui/material';
import RemoveIcon from '@mui/icons-material/Remove';
import AddIcon from '@mui/icons-material/Add';
import { rotuloMes } from '../../../lib/financas/parcelas';
import { idxDaFatura, rotuloDaFatura } from '../../../lib/financas/primeiraFatura';
import { tones } from '../../../styles/tokens';
import { maskCurrencyInput, toCurrencyInput } from '../../../utils/format';
import { ResumoDoCancelamento } from './ResumoDoCancelamento';
import { pagasPermitidas } from './textosDoCancelamento';
import { Grade } from '../../../components/ui/Grade';

interface CancelamentoParcelasProps {
  primeiraFatura: string;
  faturaDoEstorno: string | null;
  valorParcela: number;
  valorOriginal: number;
  valorPago: number;
  valorRemovido: number;
  totalOriginal: number;
  pagas: number;
  setPagas: (n: number) => void;
  comEstorno: boolean;
  setComEstorno: (v: boolean) => void;
  valorEstorno: string;
  setValorEstorno: (v: string) => void;
  valorEstornoNum: number;
  dataEstorno: string;
  setDataEstorno: (v: string) => void;
}

export function CancelamentoParcelas(p: Readonly<CancelamentoParcelasProps>) {
  const primeira = idxDaFatura(p.primeiraFatura);

  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 1.35fr) minmax(0, 1fr)' } }}>
      <Stack spacing={2.5} sx={{ p: 3 }}>
        <Box>
          <Typography variant="h6" component="h3">
            Quantas parcelas foram realmente pagas?
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25, mb: 1.5 }}>
            As demais serão removidas. As pagas continuam no histórico e nos gráficos.
          </Typography>
          <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
            <IconButton
              aria-label="Diminuir parcelas pagas"
              onClick={() => p.setPagas(pagasPermitidas(p.pagas - 1, p.totalOriginal))}
              disabled={p.pagas <= 1}
              sx={{ border: 1, borderColor: 'grey.300', width: 44, height: 44 }}
            >
              <RemoveIcon />
            </IconButton>
            <Box
              aria-live="polite"
              sx={{
                minWidth: 110,
                height: 44,
                border: 1,
                borderColor: 'primary.main',
                borderRadius: 2,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 700,
              }}
            >
              {p.pagas}&nbsp;
              <Box component="span" sx={{ fontWeight: 500, color: 'text.secondary' }}>
                de {p.totalOriginal}
              </Box>
            </Box>
            <IconButton
              aria-label="Aumentar parcelas pagas"
              onClick={() => p.setPagas(pagasPermitidas(p.pagas + 1, p.totalOriginal))}
              disabled={p.pagas >= p.totalOriginal - 1}
              sx={{ border: 1, borderColor: 'grey.300', width: 44, height: 44 }}
            >
              <AddIcon />
            </IconButton>
            <Typography variant="caption">Nenhuma paga? Exclua a compra.</Typography>
          </Stack>
        </Box>

        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(64px, 1fr))', gap: 1 }}>
          {Array.from({ length: p.totalOriginal }, (_, i) => i + 1).map((k) => {
            const mantida = k <= p.pagas;
            return (
              <Box
                key={k}
                sx={{
                  height: 44,
                  borderRadius: 1.5,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 12,
                  fontWeight: 600,
                  lineHeight: 1.2,
                  bgcolor: mantida ? tones.success.bg : 'grey.50',
                  border: '1px solid',
                  borderStyle: mantida ? 'solid' : 'dashed',
                  borderColor: mantida ? tones.success.border : 'grey.300',
                  color: mantida ? tones.success.fg : 'text.secondary',
                  textDecoration: mantida ? 'none' : 'line-through',
                }}
              >
                {k}/{p.totalOriginal}
                <Box component="small" sx={{ fontSize: 10, fontWeight: 500 }}>
                  {primeira !== null ? rotuloMes(primeira + k - 1, -1) : ''}
                </Box>
              </Box>
            );
          })}
        </Box>

        <Stack spacing={1.5} sx={{ border: 1, borderColor: 'divider', borderRadius: 2, p: 2 }}>
          <FormControlLabel
            control={<Checkbox checked={p.comEstorno} onChange={(e) => p.setComEstorno(e.target.checked)} />}
            label={
              <Box>
                <Typography sx={{ fontWeight: 600 }}>Recebi estorno de valor já pago</Typography>
                <Typography variant="body2" color="text.secondary">
                  Cria um lançamento negativo (crédito) na fatura
                </Typography>
              </Box>
            }
            sx={{ alignItems: 'flex-start', m: 0, '& .MuiCheckbox-root': { pt: 0.25 } }}
          />
          {p.comEstorno && (
            <Grade colunas={2} sx={{ gap: 1.5 }}>
              <TextField
                size="small"
                label="Valor estornado"
                value={p.valorEstorno}
                onChange={(e) => p.setValorEstorno(maskCurrencyInput(e.target.value.replace('-', '')))}
                placeholder={toCurrencyInput(p.valorParcela)}
                slotProps={{ htmlInput: { inputMode: 'decimal' } }}
              />
              <TextField
                size="small"
                label="Data do estorno"
                type="date"
                value={p.dataEstorno}
                onChange={(e) => p.setDataEstorno(e.target.value)}
                slotProps={{ inputLabel: { shrink: true } }}
              />
              {p.faturaDoEstorno !== null && (
                <Typography variant="caption" sx={{ gridColumn: '1 / -1' }}>
                  Como todo lançamento, o crédito entra na fatura de <b>{rotuloDaFatura(p.faturaDoEstorno)}</b>.
                </Typography>
              )}
            </Grade>
          )}
        </Stack>
      </Stack>

      <ResumoDoCancelamento
        primeira={primeira}
        valorParcela={p.valorParcela}
        valorOriginal={p.valorOriginal}
        valorPago={p.valorPago}
        valorRemovido={p.valorRemovido}
        totalOriginal={p.totalOriginal}
        pagas={p.pagas}
        comEstorno={p.comEstorno}
        valorEstornoNum={p.valorEstornoNum}
      />
    </Box>
  );
}
