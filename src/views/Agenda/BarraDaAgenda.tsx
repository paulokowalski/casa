import { Button, IconButton, Stack, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import ChevronLeftRoundedIcon from '@mui/icons-material/ChevronLeftRounded';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import { ROTULO_VISAO, VISOES, tituloDaVisao, type Visao } from './calendario';

export function BarraDaAgenda({
  visao,
  dataOlhada,
  irParaHoje,
  andar,
  mudarVisao,
}: Readonly<{
  visao: Visao;
  dataOlhada: string;
  irParaHoje: () => void;
  andar: (passos: 1 | -1) => void;
  mudarVisao: (visao: Visao) => void;
}>) {
  return (
    <Stack direction="row" useFlexGap sx={{ alignItems: 'center', gap: { xs: 0.5, sm: 1 }, flexWrap: 'wrap', mb: 1.5 }}>
      <Button variant="outlined" size="small" onClick={irParaHoje}>
        Hoje
      </Button>
      <Stack direction="row">
        <IconButton aria-label="Anterior" onClick={() => andar(-1)}>
          <ChevronLeftRoundedIcon />
        </IconButton>
        <IconButton aria-label="Próximo" onClick={() => andar(1)}>
          <ChevronRightRoundedIcon />
        </IconButton>
      </Stack>
      <Typography component="h2" variant="h6" sx={{ fontWeight: 700, mr: 'auto' }}>
        {tituloDaVisao(visao, dataOlhada)}
      </Typography>
      <ToggleButtonGroup
        exclusive
        size="small"
        value={visao}
        onChange={(_e, nova: Visao | null) => nova && mudarVisao(nova)}
        aria-label="Visão da agenda"
      >
        {VISOES.map((v) => (
          <ToggleButton key={v} value={v} sx={{ px: { xs: 1, sm: 1.75 }, textTransform: 'none' }}>
            {ROTULO_VISAO[v]}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>
    </Stack>
  );
}
