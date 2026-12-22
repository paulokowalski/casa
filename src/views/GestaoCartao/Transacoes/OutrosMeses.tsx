import { Box, ButtonBase, Typography } from '@mui/material';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import { SectionCard } from '../../../components/ui/SectionCard';
import { resumoDeOutrosMeses } from '../../../lib/financas/outrosMeses';
import { idxDaFatura } from '../../../lib/financas/primeiraFatura';
import { idxParaRef, nomeSemMarcacao, type MesRef } from '../../../lib/financas/parcelas';
import { alvoDeToque } from '../../../styles/tokens';
import type { CompraRegistro } from '../../../types/financas';
import { capitalize, formatCurrency, formatDateBR } from '../../../utils/format';

interface OutrosMesesProps {
  compras: CompraRegistro[];
  onAbrirMes: (ref: MesRef) => void;
}

const detalhe = (c: CompraRegistro) =>
  `${formatDateBR(c.dataCompra)} · ${capitalize(c.nomeCartao)} · ${c.numeroParcelas}x`;

export function OutrosMeses({ compras, onAbrirMes }: Readonly<OutrosMesesProps>) {
  const { titulo, aviso, visiveis } = resumoDeOutrosMeses(compras);
  const abrir = (c: CompraRegistro) => {
    const idx = idxDaFatura(c.primeiraFatura);
    if (idx !== null) onAbrirMes(idxParaRef(idx));
  };

  return (
    <SectionCard title={titulo} aria-label={titulo} subtitle={aviso} padding="flush">
      <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0, pb: 1 }}>
        {visiveis.map((c) => (
          <li key={c.id}>
            <ButtonBase
              onClick={() => abrir(c)}
              sx={{
                width: '100%',
                minHeight: alvoDeToque,
                px: { xs: 2, md: 3 },
                py: 1,
                gap: 1.5,
                textAlign: 'left',
                '&:hover, &.Mui-focusVisible': { bgcolor: 'action.hover' },
              }}
            >
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography noWrap sx={{ fontWeight: 500 }}>
                  {capitalize(nomeSemMarcacao(c.nomeProduto))}
                </Typography>
                <Typography variant="caption" component="div">
                  {detalhe(c)}
                </Typography>
              </Box>
              <Typography sx={{ fontWeight: 600, whiteSpace: 'nowrap' }}>{formatCurrency(c.valorProduto)}</Typography>
              <ChevronRightRoundedIcon fontSize="small" sx={{ color: 'text.secondary' }} />
            </ButtonBase>
          </li>
        ))}
      </Box>
    </SectionCard>
  );
}
