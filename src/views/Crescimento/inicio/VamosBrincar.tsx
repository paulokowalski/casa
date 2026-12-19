import { Box, Button, Typography } from '@mui/material';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import { cor, fonte } from '../estilo';
import type { FaixaMarcos } from '../../../types/crescimento';
import type { PropsAba } from '..';
import { titulo, cartao } from './estilo';

export function VamosBrincar({ faixa, nome, ir }: Readonly<{ faixa: FaixaMarcos; nome: string; ir: PropsAba['ir'] }>) {
  return (
    <Box component="section" aria-labelledby="t-brincar" sx={{ ...cartao, bgcolor: cor.mentaClaro }}>
      <Box>
        <Typography id="t-brincar" component="h2" sx={{ ...titulo, fontSize: '1.4rem' }}>
          Vamos brincar?
        </Typography>
        <Typography variant="body2" sx={{ color: cor.tintaSuave, fontWeight: 600 }}>
          Para estimular {nome} na fase de {faixa.nome}
        </Typography>
      </Box>
      <Box component="ol" sx={{ m: 0, p: 0, listStyle: 'none', display: 'grid', gap: 1.25 }}>
        {faixa.brincadeiras.slice(0, 4).map((b, k) => (
          <Box
            component="li"
            key={b}
            sx={{ display: 'grid', gridTemplateColumns: '28px minmax(0, 1fr)', gap: 1.25, alignItems: 'start' }}
          >
            <Box
              aria-hidden
              sx={{
                width: 28,
                height: 28,
                borderRadius: '50%',
                bgcolor: cor.menta,
                color: cor.sobrePastel,
                display: 'grid',
                placeItems: 'center',
                fontFamily: fonte.titulo,
                fontWeight: 800,
              }}
            >
              {k + 1}
            </Box>
            <Typography variant="body2" sx={{ fontWeight: 600, color: cor.tinta, pt: 0.4 }}>
              {b}
            </Typography>
          </Box>
        ))}
      </Box>
      <Button
        onClick={() => ir('marcos')}
        endIcon={<ChevronRightRoundedIcon />}
        sx={{ justifySelf: 'start', fontWeight: 800, color: cor.mentaForte, px: 0 }}
      >
        {faixa.atingidos} de {faixa.total} marcos desta fase
      </Button>
    </Box>
  );
}
