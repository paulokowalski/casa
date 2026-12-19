import { Box, Typography } from '@mui/material';
import { descricaoDaVida, trechosDaVida } from '../../lib/financas/extratoParcelas';
import { palette, tones, type Tone } from '../../styles/tokens';
import { formatCurrency } from '../../utils/format';

interface SituacaoDaBarra {
  plural: string;
  tone: Tone;
}

export function NumeroExtrato({
  rotulo,
  valor,
  detalhe,
  tone,
}: Readonly<{ rotulo: string; valor: number; detalhe: string; tone?: Tone }>) {
  return (
    <Box sx={{ border: `1px solid ${palette.gray[200]}`, borderRadius: 2, p: 1.5 }}>
      <Typography variant="caption" color="text.secondary" sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
        {tone && <Box component="span" sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: tones[tone].solid }} />}
        {rotulo}
      </Typography>
      <Typography sx={{ fontSize: '1.125rem', fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
        {formatCurrency(valor)}
      </Typography>
      <Typography variant="caption" color="text.secondary">
        {detalhe}
      </Typography>
    </Box>
  );
}

export function BarraDaVida({
  linhas,
  situacoes,
}: Readonly<{ linhas: { situacao: string }[]; situacoes: Record<string, SituacaoDaBarra> }>) {
  const partes = trechosDaVida(linhas, situacoes);
  const descricao = descricaoDaVida(partes);
  return (
    <Box>
      <Box
        role="img"
        aria-label={`Parcelas: ${descricao}`}
        sx={{
          display: 'flex',
          height: 10,
          borderRadius: 999,
          overflow: 'hidden',
          bgcolor: palette.gray[100],
          gap: '2px',
        }}
      >
        {partes.map((t) => (
          <Box
            key={t.nome}
            sx={{ flex: t.quantidade, bgcolor: t.tom === 'brand' ? tones.brand.border : tones[t.tom].solid }}
          />
        ))}
      </Box>
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.75 }}>
        {descricao}
      </Typography>
    </Box>
  );
}
