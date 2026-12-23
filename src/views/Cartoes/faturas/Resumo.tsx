import { useMemo } from 'react';
import { Box, Button, Paper, Stack, Typography } from '@mui/material';
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutlineOutlined';
import { IconBadge } from '../../../components/ui/IconBadge';
import { StatusPill } from '../../../components/ui/StatusPill';
import type { FaturaDoCartao } from '../../../types/cartoes';
import { tones } from '../../../styles/tokens';
import { formatCurrency, formatDateBR } from '../../../utils/format';
import { chave, chaveAtual, nomeMes, parcelas, vencimento } from './apoio';
import { totaisPorPessoa } from './barrasDasFaturas';

export function Resumo({
  fatura,
  ano,
  mes,
  diaVencimento,
  salvando,
  onMarcar,
}: Readonly<{
  fatura: FaturaDoCartao | undefined;
  ano: number;
  mes: number;
  diaVencimento: number | null;
  salvando: boolean;
  onMarcar: (paga: boolean) => void;
}>) {
  const t = tones.brand;
  const agora = chaveAtual();
  const atual = chave(ano, mes) === agora;
  const futura = chave(ano, mes) > agora;
  const vence = vencimento(ano, mes, diaVencimento);
  const porPessoa = useMemo(() => totaisPorPessoa(fatura), [fatura]);

  return (
    <Paper
      variant="outlined"
      component="section"
      aria-label="Fatura selecionada"
      sx={{
        borderRadius: '22px',
        p: { xs: 2, md: 2.5 },
        bgcolor: t.bg,
        border: 0,
        display: 'flex',
        alignItems: { xs: 'flex-start', sm: 'center' },
        justifyContent: 'space-between',
        flexDirection: { xs: 'column', sm: 'row' },
        gap: 2,
      }}
    >
      <Box sx={{ minWidth: 0 }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
          <IconBadge tone="brand" size={28}>
            <CalendarMonthOutlinedIcon />
          </IconBadge>
          <Typography variant="subtitle2" component="h3">
            Fatura de {nomeMes(mes)} de {ano}
          </Typography>
          {atual && (
            <StatusPill tone="success" size="sm">
              Mês atual
            </StatusPill>
          )}
          {futura && !fatura?.paga && (
            <StatusPill tone="info" size="sm">
              A vencer
            </StatusPill>
          )}
          {fatura?.paga && (
            <StatusPill tone="success" size="sm">
              {fatura.dataPagamento ? `Paga em ${formatDateBR(fatura.dataPagamento)}` : 'Paga'}
            </StatusPill>
          )}
          {fatura && !fatura.paga && !futura && (
            <StatusPill tone="warning" size="sm">
              Em aberto
            </StatusPill>
          )}
        </Stack>
        <Typography
          aria-label="Valor da fatura"
          sx={{
            mt: 1,
            color: t.fg,
            fontWeight: 700,
            letterSpacing: '-0.02em',
            fontSize: { xs: '1.75rem', md: '2rem' },
            lineHeight: 1.15,
          }}
        >
          {formatCurrency(fatura?.total ?? 0)}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          {fatura ? parcelas(fatura.parcelas.length) : 'Sem parcelas neste mês'}
          {vence && ` · vence em ${vence}`}
        </Typography>
        {fatura && (
          <Box sx={{ mt: 1.5 }}>
            <Button
              size="small"
              variant={fatura.paga ? 'text' : 'contained'}
              color={fatura.paga ? 'inherit' : 'primary'}
              startIcon={fatura.paga ? undefined : <CheckCircleOutlineIcon />}
              aria-disabled={salvando}
              sx={{ opacity: salvando ? 0.5 : 1 }}
              onClick={() => onMarcar(!fatura.paga)}
            >
              {fatura.paga ? 'Desmarcar pagamento' : 'Marcar como paga'}
            </Button>
          </Box>
        )}
      </Box>
      {porPessoa.length > 1 && (
        <Stack
          direction="row"
          spacing={0.75}
          sx={{ flexWrap: 'wrap', justifyContent: { sm: 'flex-end' }, maxWidth: { sm: '50%' } }}
        >
          {porPessoa.map(([pessoa, total]) => (
            <StatusPill key={pessoa} tone="neutral" size="sm">
              {pessoa} · {formatCurrency(total)}
            </StatusPill>
          ))}
        </Stack>
      )}
    </Paper>
  );
}
