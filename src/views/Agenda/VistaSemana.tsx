import { useEffect, useRef } from 'react';
import { Box, ButtonBase, Typography } from '@mui/material';
import type { ItemAgenda } from '../../types/agenda';
import { COR_TIPO, SOBRE_COR, DIAS_SEMANA, DURACAO_MIN, blocosDoDia, dataLonga, hora, horaNoDia } from './calendario';
import { ChipDoMes } from './VistaMes';

const HORA_PX = 48;
const ROLAR_ATE_HORA = 7;
const colunas = { xs: '34px repeat(7, minmax(0, 1fr))', sm: '52px repeat(7, minmax(0, 1fr))' };

interface VistaSemanaProps {
  dias: string[];
  hoje: string;
  minutosAgora: number;
  porDia: ReadonlyMap<string, ItemAgenda[]>;
  aoAbrir: (i: ItemAgenda) => void;
  aoVerDia: (dia: string) => void;
}

export function VistaSemana({ dias, hoje, minutosAgora, porDia, aoAbrir, aoVerDia }: Readonly<VistaSemanaProps>) {
  const rolagem = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (rolagem.current) rolagem.current.scrollTop = ROLAR_ATE_HORA * HORA_PX;
  }, []);

  return (
    <Box component="section" aria-label="Semana">
      <Box sx={{ display: 'grid', gridTemplateColumns: colunas, borderBottom: 1, borderColor: 'divider', pb: 0.5 }}>
        <Typography
          variant="caption"
          color="text.secondary"
          sx={{ alignSelf: 'end', textAlign: 'right', pr: 0.5, fontSize: { xs: '0.5625rem', sm: '0.6875rem' } }}
        >
          dia todo
        </Typography>
        {dias.map((d, k) => (
          <Box key={d} sx={{ minWidth: 0, textAlign: 'center', borderLeft: 1, borderColor: 'divider' }}>
            <Typography
              variant="caption"
              sx={{
                display: 'block',
                fontWeight: 700,
                textTransform: 'capitalize',
                color: d === hoje ? 'primary.main' : 'text.secondary',
              }}
            >
              {DIAS_SEMANA[k]}
            </Typography>
            <ButtonBase
              aria-label={`Ver ${dataLonga(d)}`}
              onClick={() => aoVerDia(d)}
              sx={{
                width: { xs: 28, sm: 38 },
                height: { xs: 28, sm: 38 },
                borderRadius: '50%',
                fontSize: { xs: '0.875rem', sm: '1.25rem' },
                ...(d === hoje
                  ? { bgcolor: 'primary.main', color: 'primary.contrastText', fontWeight: 700 }
                  : { '&:hover': { bgcolor: 'action.hover' } }),
              }}
            >
              {Number(d.slice(8))}
            </ButtonBase>
            <Box sx={{ px: 0.25, mt: 0.5, display: 'grid', gap: 0.25 }}>
              {(porDia.get(d) ?? [])
                .filter((i) => !horaNoDia(i))
                .map((i) => (
                  <ChipDoMes key={i.chave} item={i} aoAbrir={aoAbrir} />
                ))}
            </Box>
          </Box>
        ))}
      </Box>

      <Box
        ref={rolagem}
        sx={{ height: { xs: 'calc(100dvh - 330px)', md: 'calc(100dvh - 320px)' }, minHeight: 360, overflowY: 'auto' }}
      >
        <Box sx={{ display: 'grid', gridTemplateColumns: colunas, height: 24 * HORA_PX }}>
          <Box aria-hidden>
            {Array.from({ length: 24 }, (_, h) => (
              <Typography
                key={h}
                variant="caption"
                color="text.secondary"
                sx={{
                  display: 'block',
                  height: HORA_PX,
                  textAlign: 'right',
                  pr: 0.5,
                  transform: 'translateY(-0.6em)',
                  fontSize: { xs: '0.5625rem', sm: '0.6875rem' },
                }}
              >
                {h ? `${h}h` : ''}
              </Typography>
            ))}
          </Box>
          {dias.map((d) => (
            <Box
              key={d}
              sx={(t) => ({
                position: 'relative',
                minWidth: 0,
                borderLeft: 1,
                borderColor: 'divider',
                backgroundImage: `repeating-linear-gradient(to bottom, transparent 0 ${HORA_PX - 1}px, ${t.palette.divider} ${HORA_PX - 1}px ${HORA_PX}px)`,
              })}
            >
              {blocosDoDia(porDia.get(d) ?? []).map((b) => (
                <ButtonBase
                  key={b.item.chave}
                  aria-label={`${hora(b.item.hora)} ${b.item.titulo}`}
                  onClick={() => aoAbrir(b.item)}
                  sx={{
                    position: 'absolute',
                    top: (b.inicio / 60) * HORA_PX,
                    height: (DURACAO_MIN / 60) * HORA_PX - 2,
                    left: `calc(${(100 * b.coluna) / b.colunas}% + 1px)`,
                    width: `calc(${100 / b.colunas}% - 3px)`,
                    display: 'block',
                    textAlign: 'left',
                    overflow: 'hidden',
                    px: 0.5,
                    py: 0.25,
                    borderRadius: 1,
                    bgcolor: COR_TIPO[b.item.tipo],
                    color: SOBRE_COR,
                    fontSize: { xs: '0.5625rem', sm: '0.75rem' },
                    lineHeight: 1.3,
                    opacity: b.item.concluido ? 0.5 : 1,
                    textDecoration: b.item.concluido ? 'line-through' : 'none',
                  }}
                >
                  <Box component="span" sx={{ display: 'block', fontWeight: 700 }}>
                    {b.item.titulo}
                  </Box>
                  <Box component="span" sx={{ display: { xs: 'none', sm: 'block' } }}>
                    {[hora(b.item.hora), b.item.local].filter(Boolean).join(' · ')}
                  </Box>
                </ButtonBase>
              ))}
              {d === hoje && (
                <Box
                  aria-hidden
                  sx={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    top: (minutosAgora / 60) * HORA_PX,
                    height: 2,
                    bgcolor: 'error.main',
                    zIndex: 1,
                    '&::before': {
                      content: '""',
                      position: 'absolute',
                      left: -5,
                      top: -4,
                      width: 10,
                      height: 10,
                      borderRadius: '50%',
                      bgcolor: 'error.main',
                    },
                  }}
                />
              )}
            </Box>
          ))}
        </Box>
      </Box>
    </Box>
  );
}
