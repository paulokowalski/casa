import { Box, Typography } from '@mui/material';
import { cor, fonte, sombraTinta } from '../estilo';
import { ateLinhas } from '../../../styles/tokens';
import type { Compromisso } from '../../../types/crescimento';
import type { PropsAba } from '..';
import type { Aba } from '../telaDoCrescimento';
import { prazoDoCompromisso } from './prazoDoCompromisso';
import { MESES, titulo, cartao } from './estilo';

const AGENDA_COR: Record<Compromisso['tipo'], string> = {
  VACINA: cor.menta,
  CONSULTA: cor.azul,
  MESVERSARIO: cor.amarelo,
};

const ABA_DO_TIPO: Record<Compromisso['tipo'], Aba> = {
  VACINA: 'vacinas',
  CONSULTA: 'consultas',
  MESVERSARIO: 'album',
};

export function VemAi({ agenda, ir }: Readonly<{ agenda: Compromisso[]; ir: PropsAba['ir'] }>) {
  return (
    <Box component="section" aria-labelledby="t-agenda" sx={cartao}>
      <Typography id="t-agenda" component="h2" sx={{ ...titulo, fontSize: '1.4rem' }}>
        Vem aí
      </Typography>
      {agenda.length === 0 && (
        <Typography variant="body2" sx={{ color: cor.tintaSuave }}>
          Nada nos próximos 60 dias.
        </Typography>
      )}
      {agenda.map((c) => {
        const [, m, d] = c.data.slice(0, 10).split('-').map(Number);
        return (
          <Box
            key={[c.tipo, c.data, ...c.referencias].join()}
            component="button"
            type="button"
            onClick={() => ir(ABA_DO_TIPO[c.tipo])}
            sx={{
              display: 'grid',
              gridTemplateColumns: '52px minmax(0, 1fr)',
              gap: 1.5,
              alignItems: 'center',
              border: 0,
              bgcolor: 'transparent',
              p: 0,
              font: 'inherit',
              color: cor.tinta,
              textAlign: 'left',
              cursor: 'pointer',
              borderRadius: 3,
              '&:focus-visible': { outline: `3px solid ${cor.lilasForte}`, outlineOffset: 3 },
            }}
          >
            {/* folhinha de calendário */}
            <Box
              sx={{
                width: 52,
                borderRadius: '14px',
                overflow: 'hidden',
                textAlign: 'center',
                bgcolor: cor.creme,
                boxShadow: `0 3px 0 ${sombraTinta(0.08)}`,
                fontFamily: fonte.titulo,
                fontWeight: 800,
                lineHeight: 1,
              }}
            >
              <Box
                sx={{
                  bgcolor: c.atrasado ? cor.rosa : AGENDA_COR[c.tipo],
                  color: cor.sobrePastel,
                  fontSize: '0.66rem',
                  letterSpacing: '0.06em',
                  textTransform: 'capitalize',
                  py: '3px',
                }}
              >
                {MESES[m - 1]}
              </Box>
              <Box sx={{ fontSize: '1.35rem', pt: '5px', pb: '6px' }}>{String(d).padStart(2, '0')}</Box>
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <Typography sx={{ fontWeight: 800, lineHeight: 1.25 }}>{c.titulo}</Typography>
              <Typography
                variant="body2"
                sx={{ ...ateLinhas(2), fontWeight: 600, color: c.atrasado ? cor.rosaForte : cor.tintaSuave }}
              >
                {[prazoDoCompromisso(c), c.detalhe].filter(Boolean).join(' · ')}
              </Typography>
            </Box>
          </Box>
        );
      })}
    </Box>
  );
}
