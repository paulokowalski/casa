import { Box, ButtonBase, Stack, Typography, useMediaQuery, useTheme } from '@mui/material';
import { MONTHS_PT } from '../../utils/format';
import type { ItemAgenda } from '../../types/agenda';
import {
  COR_TIPO,
  SOBRE_COR,
  DIAS_SEMANA,
  ROTULO_TIPO,
  dataLonga,
  hora,
  tiposPresentes,
  visiveisNoDia,
} from './calendario';
import { Grade } from '../../components/ui/Grade';

interface VistaMesProps {
  dias: string[];
  /** mês mostrado, de 0 a 11 */
  mes: number;
  ano: number;
  hoje: string;
  porDia: ReadonlyMap<string, ItemAgenda[]>;
  aoAbrir: (i: ItemAgenda) => void;
  aoVerDia: (dia: string) => void;
}

/** Um item no mês: com hora, "● 09:30 Título"; do dia todo ou de vários dias, uma barra colorida. */
export function ChipDoMes({ item: i, aoAbrir }: Readonly<{ item: ItemAgenda; aoAbrir: (i: ItemAgenda) => void }>) {
  const h = hora(i.hora);
  return (
    <ButtonBase
      aria-label={`${h ? `${h} ` : ''}${i.titulo}`}
      onClick={() => aoAbrir(i)}
      sx={{
        display: 'flex',
        justifyContent: 'flex-start',
        gap: 0.5,
        width: '100%',
        minWidth: 0,
        px: 0.5,
        borderRadius: 0.75,
        fontSize: { xs: '0.625rem', sm: '0.75rem' },
        fontWeight: 600,
        lineHeight: 1.6,
        whiteSpace: 'nowrap',
        opacity: i.concluido ? 0.5 : 1,
        textDecoration: i.concluido ? 'line-through' : 'none',
        ...(h
          ? { color: 'text.primary', '&:hover': { bgcolor: 'action.hover' } }
          : { bgcolor: COR_TIPO[i.tipo], color: SOBRE_COR }),
      }}
    >
      {h && (
        <>
          <Box
            component="span"
            sx={{
              display: { xs: 'none', sm: 'block' },
              flexShrink: 0,
              width: 8,
              height: 8,
              borderRadius: '50%',
              bgcolor: COR_TIPO[i.tipo],
            }}
          />
          <Box
            component="span"
            sx={{ display: { xs: 'none', sm: 'inline' }, color: 'text.secondary', fontWeight: 500 }}
          >
            {h}
          </Box>
        </>
      )}
      <Box component="span" sx={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
        {i.titulo}
      </Box>
    </ButtonBase>
  );
}

export function VistaMes({ dias, mes, ano, hoje, porDia, aoAbrir, aoVerDia }: Readonly<VistaMesProps>) {
  const theme = useTheme();
  const celular = useMediaQuery(theme.breakpoints.down('sm'), { noSsr: true });
  const cabem = celular ? 3 : 4;
  const tipos = tiposPresentes(porDia);

  return (
    <>
      <Grade role="grid" aria-label={`Calendário de ${MONTHS_PT[mes]} de ${ano}`} colunas={7}>
        {DIAS_SEMANA.map((d) => (
          <Typography
            key={d}
            variant="caption"
            color="text.secondary"
            sx={{ textAlign: 'center', fontWeight: 700, textTransform: 'capitalize', pb: 0.5 }}
          >
            {d}
          </Typography>
        ))}
        {dias.map((d) => {
          const doDia = porDia.get(d) ?? [];
          const { mostra, mais } = visiveisNoDia(doDia, cabem);
          const foraDoMes = Number(d.slice(5, 7)) - 1 !== mes;
          return (
            <Stack
              key={d}
              role="gridcell"
              aria-label={`${dataLonga(d)}${doDia.length ? `: ${doDia.map((c) => c.titulo).join(', ')}` : ''}`}
              sx={{
                minWidth: 0,
                minHeight: { xs: 88, sm: 112 },
                p: 0.25,
                borderTop: 1,
                borderLeft: 1,
                borderColor: 'divider',
                overflow: 'hidden',
              }}
            >
              <ButtonBase
                aria-label={`Ver ${dataLonga(d)}`}
                onClick={() => aoVerDia(d)}
                sx={{
                  alignSelf: 'center',
                  width: 26,
                  height: 26,
                  mb: 0.25,
                  borderRadius: '50%',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  color: foraDoMes ? 'text.disabled' : 'text.primary',
                  ...(d === hoje
                    ? { bgcolor: 'primary.main', color: 'primary.contrastText' }
                    : { '&:hover': { bgcolor: 'action.hover' } }),
                }}
              >
                {Number(d.slice(8))}
              </ButtonBase>
              {mostra.map((i) => (
                <ChipDoMes key={i.chave} item={i} aoAbrir={aoAbrir} />
              ))}
              {mais > 0 && (
                <ButtonBase
                  onClick={() => aoVerDia(d)}
                  sx={{
                    justifyContent: 'flex-start',
                    px: 0.5,
                    fontSize: { xs: '0.625rem', sm: '0.75rem' },
                    fontWeight: 600,
                    color: 'text.secondary',
                  }}
                >
                  +{mais} mais
                </ButtonBase>
              )}
            </Stack>
          );
        })}
      </Grade>
      {tipos.length > 0 && (
        <Stack direction="row" spacing={2} useFlexGap sx={{ mt: 1.5, flexWrap: 'wrap' }}>
          {tipos.map((t) => (
            <Stack key={t} direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
              <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: COR_TIPO[t] }} />
              <Typography variant="caption" color="text.secondary">
                {ROTULO_TIPO[t]}
              </Typography>
            </Stack>
          ))}
        </Stack>
      )}
    </>
  );
}
