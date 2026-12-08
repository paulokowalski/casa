import { useMemo } from 'react';
import { Box, Button, ButtonBase, Paper, Stack, Typography } from '@mui/material';
import { Dica } from '../../../components/ui/Dica';
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutlineOutlined';
import { IconBadge } from '../../../components/ui/IconBadge';
import { StatusPill } from '../../../components/ui/StatusPill';
import type { FaturaDoCartao } from '../../../types/cartoes';
import { palette, surface, tones } from '../../../styles/tokens';
import { formatCurrency, formatDateBR, MONTHS_SHORT_PT } from '../../../utils/format';
import { Grade } from '../../../components/ui/Grade';
import { chave, chaveAtual, ALTURA_BARRAS, nomeMes, parcelas, vencimento } from './apoio';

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
  const porPessoa = useMemo(() => {
    const totais = new Map<string, number>();
    for (const p of fatura?.parcelas ?? []) totais.set(p.pessoa, (totais.get(p.pessoa) ?? 0) + p.valor);
    return [...totais.entries()].sort((a, b) => b[1] - a[1]);
  }, [fatura]);

  return (
    <Paper
      variant="outlined"
      component="section"
      aria-label="Fatura selecionada"
      sx={{
        borderRadius: 4,
        p: { xs: 2, md: 2.5 },
        bgcolor: t.bg,
        borderColor: t.border,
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
              disabled={salvando}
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

export function Barras({
  faturas,
  ano,
  mes,
  onEscolher,
}: Readonly<{ faturas: FaturaDoCartao[]; ano: number; mes: number; onEscolher: (mes: number) => void }>) {
  const maior = Math.max(...faturas.map((f) => Math.abs(f.total)), 0) || 1;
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
        const altura = f ? Math.max(6, (Math.abs(f.total) / maior) * ALTURA_BARRAS) : 2;
        const dica = f
          ? `${nomeMes(m)} de ${ano}: ${formatCurrency(f.total)} · ${parcelas(f.parcelas.length)}${f.paga ? ' · paga' : ''}`
          : `${nomeMes(m)} de ${ano}: sem fatura`;
        let cor: string = palette.gray[200];
        if (f && escolhido) cor = palette.brand[600];
        else if (f) cor = f.paga ? palette.success[200] : palette.brand[200];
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
                    bgcolor: escolhido ? palette.brand[50] : 'transparent',
                    transition: 'background-color 160ms',
                    '&:hover': { bgcolor: escolhido ? palette.brand[50] : surface.subtle },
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
