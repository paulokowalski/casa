import { Accordion, AccordionDetails, AccordionSummary, Alert, Box, Skeleton, Typography } from '@mui/material';
import ExpandMoreRoundedIcon from '@mui/icons-material/ExpandMoreRounded';
import { EmptyState } from '../../components/ui/EmptyState';
import { colors } from '../../styles/colors';
import type { ArHoras } from '../../types/arCondicionado';
import { DIAS_NO_GRAFICO, opacidadeDaHora } from './apoio';
import { celulaDaHora, colunaDaHora } from './rotulos';

function MapaPorHora({ horas }: Readonly<{ horas: ArHoras[] }>) {
  if (horas.length === 0) return <EmptyState compact message="Sem histórico ainda." />;
  return (
    <Box sx={{ overflowX: 'auto' }}>
      <Typography variant="caption" color="text.secondary">
        % do tempo ligado em cada hora, últimos {DIAS_NO_GRAFICO} dias
      </Typography>
      <Box
        role="table"
        aria-label="Percentual ligado por hora"
        sx={{
          display: 'grid',
          gridTemplateColumns: '110px repeat(24, minmax(18px, 1fr))',
          gap: '2px',
          minWidth: 560,
          mt: 1,
        }}
      >
        <Box role="row" sx={{ display: 'contents' }}>
          <Box role="columnheader" />
          {Array.from({ length: 24 }, (_, h) => (
            <Typography key={h} role="columnheader" variant="caption" sx={{ textAlign: 'center' }}>
              {colunaDaHora(h)}
            </Typography>
          ))}
        </Box>
        {horas.map((a) => (
          <Box key={a.aparelho} role="row" sx={{ display: 'contents' }}>
            <Typography role="rowheader" variant="body2" noWrap>
              {a.nome}
            </Typography>
            {a.percentualLigado.map((p, h) => {
              const celula = celulaDaHora(a.nome, h, p);
              return (
                <Box
                  key={h}
                  role="cell"
                  title={celula.titulo}
                  aria-label={celula.rotulo}
                  sx={{ height: 24, borderRadius: 0.5, bgcolor: 'action.hover', position: 'relative' }}
                >
                  <Box
                    sx={{
                      position: 'absolute',
                      inset: 0,
                      borderRadius: 0.5,
                      bgcolor: colors.chart.primary,
                      opacity: opacidadeDaHora(p),
                    }}
                  />
                </Box>
              );
            })}
          </Box>
        ))}
      </Box>
    </Box>
  );
}

export function QuandoFicamLigados({ horas, erro }: Readonly<{ horas: ArHoras[] | null; erro: string | null }>) {
  return (
    <Accordion
      disableGutters
      sx={{ borderRadius: '12px !important', border: 1, borderColor: 'divider', '&::before': { display: 'none' } }}
      elevation={0}
    >
      <AccordionSummary expandIcon={<ExpandMoreRoundedIcon />}>
        <Typography sx={{ fontWeight: 600 }}>Quando cada ar fica ligado</Typography>
      </AccordionSummary>
      <AccordionDetails>
        {erro && <Alert severity="warning">{erro}</Alert>}
        {horas && <MapaPorHora horas={horas} />}
        {!horas && !erro && <Skeleton variant="rounded" height={120} />}
      </AccordionDetails>
    </Accordion>
  );
}
