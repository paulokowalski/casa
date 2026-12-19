import type { MouseEvent } from 'react';
import { Box, IconButton, Stack, Typography } from '@mui/material';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import { lerCancelamento, nomeSemMarcacao } from '../../../lib/financas/parcelas';
import { detalheNoCelular, type AcaoTransacao } from '../../../lib/financas/transacoes';
import { tones } from '../../../styles/tokens';
import type { Parcela } from '../../../types/financas';
import { capitalize, formatCurrency, formatDateBR } from '../../../utils/format';
import { StatusPill } from '../../../components/ui/StatusPill';
import { NomeCompra, Selos } from './PecasDaTransacao';

interface PropsDaLinha {
  p: Parcela;
  recorrente: boolean;
  onAcao: (acao: AcaoTransacao, parcela: Parcela) => void;
}

const corDoValor = (p: Parcela) => (p.valorParcela < 0 ? tones.success.fg : 'text.primary');

export function DescricaoDaTransacao({ p, recorrente, onAcao }: Readonly<PropsDaLinha>) {
  return (
    <Box sx={{ minWidth: 0 }}>
      <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
        <NomeCompra
          p={p}
          onAbrir={(x) => onAcao('parcelas', x)}
          sx={{ fontWeight: 500, color: lerCancelamento(p.nomeCompra) ? 'text.secondary' : 'text.primary' }}
        />
        <Selos p={p} recorrente={recorrente} />
      </Stack>
      <Typography variant="caption">Compra em {formatDateBR(p.dataCompra)}</Typography>
    </Box>
  );
}

export function CategoriaDaTransacao({ p }: Readonly<{ p: Parcela }>) {
  if (!p.categoria) return <Typography color="text.secondary">—</Typography>;
  return <StatusPill tone="neutral">{capitalize(p.categoria)}</StatusPill>;
}

export function ValorDaTransacao({ p }: Readonly<{ p: Parcela }>) {
  return <Typography sx={{ fontWeight: 600, color: corDoValor(p) }}>{formatCurrency(p.valorParcela)}</Typography>;
}

export function TransacaoNoCelular({
  p,
  recorrente,
  onAcao,
  onAbrirMenu,
}: Readonly<PropsDaLinha & { onAbrirMenu: (e: MouseEvent<HTMLElement>, parcela: Parcela) => void }>) {
  return (
    <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
          <NomeCompra p={p} onAbrir={(x) => onAcao('parcelas', x)} sx={{ fontWeight: 600 }} />
          <Selos p={p} recorrente={recorrente} />
        </Stack>
        <Typography variant="caption" component="div" sx={{ mt: 0.25 }}>
          {detalheNoCelular(p)}
        </Typography>
      </Box>
      <Box sx={{ textAlign: 'right' }}>
        <ValorDaTransacao p={p} />
        {p.numeroTotalParcela > 1 && p.valorFaltante > 0 && (
          <Typography variant="caption">resta {formatCurrency(p.valorFaltante, true)}</Typography>
        )}
      </Box>
      <IconButton
        aria-label={`Ações de ${nomeSemMarcacao(p.nomeCompra)}`}
        onClick={(e) => onAbrirMenu(e, p)}
        edge="end"
      >
        <MoreVertIcon />
      </IconButton>
    </Stack>
  );
}
