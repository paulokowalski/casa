import { Box, Typography } from '@mui/material';
import { EmptyState } from '../../components/ui/EmptyState';
import { StatusPill } from '../../components/ui/StatusPill';
import type { ProximosMeses as Dados } from '../../lib/financas/proximosMeses';
import { rotuloMesAno } from '../../lib/financas/parcelas';
import { palette } from '../../styles/tokens';
import { formatCurrency } from '../../utils/format';

export function FimDosParcelamentos({ d }: Readonly<{ d: Dados }>) {
  return (
    <Box
      sx={{
        borderLeft: { lg: `1px solid ${palette.gray[100]}` },
        borderTop: { xs: `1px solid ${palette.gray[100]}`, lg: 'none' },
        pl: { lg: 2.5 },
        pt: { xs: 2, lg: 0 },
        minWidth: 0,
      }}
    >
      <Typography variant="body2" sx={{ fontWeight: 600 }}>
        Quando cada parcelamento termina
      </Typography>
      <Typography variant="caption" color="text.secondary">
        E quanto libera por mês a partir dali
      </Typography>
      {d.terminam.length === 0 ? (
        <EmptyState message="Nenhum parcelamento termina nos próximos 12 meses." compact />
      ) : (
        <Box component="ol" sx={{ listStyle: 'none', m: 0, mt: 1, p: 0, maxHeight: 300, overflowY: 'auto' }}>
          {d.terminam.map((t, i) => (
            <Box
              component="li"
              key={i}
              sx={{
                display: 'grid',
                gridTemplateColumns: '52px minmax(0, 1fr) auto',
                gap: 1.25,
                alignItems: 'center',
                py: 1.25,
                borderTop: `1px solid ${palette.gray[100]}`,
              }}
            >
              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                {rotuloMesAno(t.idx)}
              </Typography>
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="body2" sx={{ fontWeight: 500 }} noWrap title={t.nome}>
                  {t.nome}
                </Typography>
                <Typography variant="caption" noWrap color="text.secondary" sx={{ display: 'block' }}>
                  {t.cartao} · {t.parcela}
                </Typography>
              </Box>
              <StatusPill tone="success">+{formatCurrency(t.libera, true)}</StatusPill>
            </Box>
          ))}
        </Box>
      )}
    </Box>
  );
}
