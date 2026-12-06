import { Box } from '@mui/material';
import SellOutlinedIcon from '@mui/icons-material/SellOutlined';
import TrendingDownOutlinedIcon from '@mui/icons-material/TrendingDownOutlined';
import FunctionsOutlinedIcon from '@mui/icons-material/FunctionsOutlined';
import FlagOutlinedIcon from '@mui/icons-material/FlagOutlined';
import { KpiCard } from '../ui/KpiCard';

interface ValorComRodape {
  valor: number | null;
  rodape?: string;
}

interface ResumoDePrecosProps {
  formatar: (v: number) => string;
  agora: ValorComRodape;
  menor: ValorComRodape;
  media: ValorComRodape & { rotulo: string };
  alvo: number | null;
}

/** Os quatro números do cartão de um item monitorado: preço agora, menor já visto, média e distância do alvo. */
export function ResumoDePrecos({ formatar, agora, menor, media, alvo }: Readonly<ResumoDePrecosProps>) {
  const falta = agora.valor !== null && alvo ? Math.round((agora.valor - alvo) * 100) / 100 : null;
  const ou = (v: number | null) => (v ? formatar(v) : '—');
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', md: 'repeat(4, minmax(0, 1fr))' },
        gap: { xs: 1.5, md: 2 },
      }}
    >
      <KpiCard
        label="Melhor preço agora"
        tone="brand"
        icon={<SellOutlinedIcon />}
        value={ou(agora.valor)}
        footer={agora.rodape}
      />
      <KpiCard
        label="Menor já visto"
        tone="success"
        icon={<TrendingDownOutlinedIcon />}
        value={ou(menor.valor)}
        footer={menor.rodape}
      />
      <KpiCard
        label={media.rotulo}
        tone="info"
        icon={<FunctionsOutlinedIcon />}
        value={ou(media.valor)}
        footer={media.rodape}
      />
      <KpiCard
        label="Distância do alvo"
        tone={falta !== null && falta <= 0 ? 'success' : 'warning'}
        icon={<FlagOutlinedIcon />}
        value={falta === null ? '—' : falta <= 0 ? 'No alvo!' : `+${formatar(falta)}`}
        footer={alvo ? `alvo ${formatar(alvo)}` : 'sem preço-alvo'}
      />
    </Box>
  );
}
