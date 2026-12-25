import { useState } from 'react';
import { Box, Button, Stack, Typography } from '@mui/material';
import { Grade } from '../../components/ui/Grade';
import { StatusPill } from '../../components/ui/StatusPill';
import type { SeriePreco } from '../../types/passagens';
import { brl, dataCurta, datas, diaDaSemana, escalas } from './apoio';
import {
  DATAS_VISIVEIS,
  duracaoDaViagem,
  emOrdemDeData,
  entreAsMaisBaratas,
  menorPrecoDeCadaIda,
} from './melhoresDatas';
import { quandoFoiVisto } from './telaDePassagens';

function BotaoDaData({
  serie,
  destaque,
  escolhida,
  aoEscolher,
}: Readonly<{ serie: SeriePreco; destaque: boolean; escolhida: boolean; aoEscolher: () => void }>) {
  return (
    <Button
      variant="outlined"
      aria-pressed={escolhida}
      onClick={aoEscolher}
      sx={{
        flexDirection: 'column',
        justifyContent: 'flex-start',
        minWidth: 0,
        px: 0.5,
        py: 1,
        borderRadius: 2,
        ...(escolhida && { borderColor: 'primary.main', '&:hover': { borderColor: 'primary.main' } }),
      }}
    >
      <Typography variant="caption" component="span" color="text.secondary" noWrap>
        {diaDaSemana(serie.ida)}, {dataCurta(serie.ida)}
      </Typography>
      <Typography variant="body2" component="span" color="text.primary" sx={{ fontWeight: 600 }} noWrap>
        {brl(serie.ultimo.preco)}
      </Typography>
      {destaque && (
        <StatusPill tone="success" size="sm">
          mais barata
        </StatusPill>
      )}
    </Button>
  );
}

function DetalheDaData({ serie }: Readonly<{ serie: SeriePreco }>) {
  return (
    <Stack
      direction={{ xs: 'column', sm: 'row' }}
      spacing={1}
      sx={{ alignItems: { sm: 'center' }, justifyContent: 'space-between' }}
    >
      <Box>
        <Typography variant="body2" sx={{ fontWeight: 600 }}>
          {serie.origem} → {serie.destino} · {brl(serie.ultimo.preco)}
        </Typography>
        <Typography variant="caption" color="text.secondary" component="div">
          {datas(serie)}
          {serie.volta && ` · ${duracaoDaViagem(serie)}`} · {serie.ultimo.cias} · {escalas(serie.ultimo.escalas)} ·{' '}
          {quandoFoiVisto(serie)}
        </Typography>
      </Box>
      <Button
        component="a"
        href={serie.url}
        target="_blank"
        rel="noopener noreferrer"
        size="small"
        sx={{ alignSelf: { xs: 'flex-start', sm: 'center' }, flexShrink: 0 }}
      >
        Ver o voo
      </Button>
    </Stack>
  );
}

export function MelhoresDatas({ series }: Readonly<{ series: SeriePreco[] }>) {
  const [todas, setTodas] = useState(false);
  const [idaEscolhida, setIdaEscolhida] = useState<string | null>(null);
  const porPreco = menorPrecoDeCadaIda(series);
  if (porPreco.length < 2) return null;
  const visiveis = emOrdemDeData(porPreco, todas ? porPreco.length : DATAS_VISIVEIS);
  const escolhida = visiveis.find((s) => s.ida === idaEscolhida);

  return (
    <Stack component="section" aria-label="Melhores datas" spacing={1.5}>
      <Box>
        <Typography variant="body1" component="h3" sx={{ fontWeight: 600 }}>
          Melhores datas
        </Typography>
        <Typography variant="caption" color="text.secondary">
          Menor preço de cada ida. Toque numa data para ver o voo.
        </Typography>
      </Box>
      <Grade colunas={{ xs: 3, sm: 4, md: 6 }} sx={{ gap: 1 }}>
        {visiveis.map((s) => (
          <BotaoDaData
            key={s.ida}
            serie={s}
            destaque={entreAsMaisBaratas(s, porPreco)}
            escolhida={s === escolhida}
            aoEscolher={() => setIdaEscolhida(s === escolhida ? null : s.ida)}
          />
        ))}
      </Grade>
      <Box aria-live="polite">{escolhida && <DetalheDaData serie={escolhida} />}</Box>
      {porPreco.length > DATAS_VISIVEIS && (
        <Button size="small" onClick={() => setTodas((v) => !v)} sx={{ alignSelf: 'flex-start' }}>
          {todas ? `Mostrar só as ${DATAS_VISIVEIS} mais baratas` : `Ver todas as ${porPreco.length} datas`}
        </Button>
      )}
    </Stack>
  );
}
