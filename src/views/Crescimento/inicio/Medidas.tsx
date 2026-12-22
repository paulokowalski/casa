import { Alert, Box, Button, Typography, Stack } from '@mui/material';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import { cor, sombraTinta } from '../estilo';
import { cm, gramas, kg } from '../formato';
import { detalheDaMedida, esperadoDoGanho, fraseDaAltura, fraseDaCabeca, fraseDoPeso } from './comparacoes';
import { Cabeca, Melancia, Regua } from './DesenhosDasMedidas';
import type { Crianca, Faixa, Resumo } from '../../../types/crescimento';
import type { PropsAba } from '..';
import { Grade } from '../../../components/ui/Grade';
import { semMovimento, titulo } from './estilo';

const FAIXA_COR: Record<Faixa, string> = {
  ABAIXO: cor.amareloForte,
  LIMITE_INFERIOR: cor.amareloForte,
  ESPERADA: cor.mentaForte,
  LIMITE_SUPERIOR: cor.amareloForte,
  ACIMA: cor.amareloForte,
};

export function Medidas({ resumo, crianca, ir }: Readonly<{ resumo: Resumo; crianca: Crianca; ir: PropsAba['ir'] }>) {
  const { PESO: peso, COMPRIMENTO: altura, PERIMETRO: cabeca } = resumo.ultimas;
  const adesivos = [
    {
      id: 'peso',
      rotulo: 'Peso',
      u: peso,
      valor: peso ? kg(peso.valor) : '–',
      frase: fraseDoPeso(peso),
      fundo: cor.rosaClaro,
      tinta: cor.rosaForte,
      desenho: <Melancia />,
    },
    {
      id: 'altura',
      rotulo: 'Altura',
      u: altura,
      valor: altura ? cm(altura.valor) : '–',
      frase: fraseDaAltura(altura),
      fundo: cor.azulClaro,
      tinta: cor.azulForte,
      desenho: <Regua />,
    },
    {
      id: 'cabeca',
      rotulo: 'Cabeça',
      u: cabeca,
      valor: cabeca ? cm(cabeca.valor) : '–',
      frase: fraseDaCabeca(cabeca, crianca.perimetroNascerCm),
      fundo: cor.lilasClaro,
      tinta: cor.lilasForte,
      desenho: <Cabeca />,
    },
  ];

  return (
    <Box component="section" aria-labelledby="t-medidas">
      <Stack
        direction="row"
        spacing={1}
        sx={{ justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap' }}
      >
        <Typography id="t-medidas" component="h2" sx={{ ...titulo, fontSize: '1.75rem' }}>
          Como estou crescendo
        </Typography>
        <Button
          size="small"
          onClick={() => ir('curvas')}
          endIcon={<ChevronRightRoundedIcon />}
          sx={{ fontWeight: 800, color: cor.rosaForte }}
        >
          Ver curvas
        </Button>
      </Stack>
      <Grade colunas={3} sx={{ gap: { xs: 1, sm: 1.5 }, mt: 1.5 }}>
        {adesivos.map((m) => (
          <Box
            key={m.id}
            component="button"
            type="button"
            onClick={() => ir('curvas')}
            sx={{
              border: 0,
              font: 'inherit',
              color: cor.tinta,
              cursor: 'pointer',
              bgcolor: m.fundo,
              borderRadius: '28px',
              p: { xs: '14px 6px 12px', sm: '16px 10px 14px' },
              display: 'grid',
              gap: 0.5,
              justifyItems: 'center',
              alignContent: 'start',
              textAlign: 'center',
              boxShadow: `0 5px 0 ${sombraTinta(0.07)}`,
              transition: 'transform .25s',
              '&:hover': { transform: 'rotate(-2deg) translateY(-2px)' },
              '&:focus-visible': { outline: `3px solid ${cor.lilasForte}`, outlineOffset: 3 },
              ...semMovimento,
            }}
          >
            <Box sx={{ width: { xs: 48, sm: 64 }, height: { xs: 48, sm: 64 } }}>{m.desenho}</Box>
            <Box
              sx={{
                fontSize: '0.7rem',
                fontWeight: 800,
                letterSpacing: '0.06em',
                textTransform: 'capitalize',
                color: m.tinta,
              }}
            >
              {m.rotulo}
            </Box>
            <Box
              sx={{
                ...titulo,
                fontSize: { xs: '1.2rem', sm: '1.6rem' },
                lineHeight: 1,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {m.valor}
            </Box>
            <Box sx={{ fontSize: '0.78rem', fontWeight: 700, color: cor.tintaSuave, lineHeight: 1.25 }}>{m.frase}</Box>
            {m.u && (
              <Box
                sx={{ fontSize: '0.72rem', fontWeight: 800, color: m.u.faixa ? FAIXA_COR[m.u.faixa] : cor.tintaSuave }}
              >
                {detalheDaMedida(m.u)}
              </Box>
            )}
          </Box>
        ))}
      </Grade>
      {resumo.ganhoPeso && (
        <Typography variant="body2" sx={{ mt: 1.5, textAlign: 'center', color: cor.tintaSuave }}>
          Ganhou <b>{gramas(resumo.ganhoPeso.gramas)}</b> em {resumo.ganhoPeso.dias} dias (
          {Math.round(resumo.ganhoPeso.gramasPorDia)} g/dia
          {esperadoDoGanho(resumo.ganhoPeso)}
          ).
        </Typography>
      )}
      {resumo.alertas.map((al) => (
        <Alert
          key={al.codigo + (al.indicador ?? '')}
          severity={al.nivel === 'ATENCAO' ? 'warning' : 'info'}
          sx={{ mt: 1, borderRadius: 4 }}
        >
          <strong>{al.titulo}.</strong> {al.texto}
        </Alert>
      ))}
    </Box>
  );
}
