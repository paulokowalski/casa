import { Alert, Box, Button, Typography, Stack } from '@mui/material';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import { cor, sombraTinta } from '../estilo';
import { cm, kg } from '../formato';
import { detalheDaMedida, fraseDaAltura, fraseDaCabeca, fraseDoGanho, fraseDoPeso } from './comparacoes';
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

const PESAGEM_ATRASADA = 'PESAGEM_ATRASADA';

export function Medidas({
  resumo,
  crianca,
  ir,
  registrar,
}: Readonly<{ resumo: Resumo; crianca: Crianca; ir: PropsAba['ir']; registrar: (() => void) | null }>) {
  const { PESO: peso, COMPRIMENTO: altura, PERIMETRO: cabeca } = resumo.ultimas;
  const ganho = resumo.ganhoPeso ? fraseDoGanho(resumo.ganhoPeso) : null;
  const adesivos = [
    {
      id: 'peso',
      indicador: 'PESO' as const,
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
      indicador: 'COMPRIMENTO' as const,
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
      indicador: 'PERIMETRO' as const,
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
        <Stack direction="row" spacing={0.5}>
          {registrar && (
            <Button
              size="small"
              onClick={registrar}
              startIcon={<AddRoundedIcon />}
              sx={{ fontWeight: 800, color: cor.rosaForte, minHeight: 44 }}
            >
              Registrar medida
            </Button>
          )}
          <Button
            size="small"
            onClick={() => ir('curvas')}
            endIcon={<ChevronRightRoundedIcon />}
            sx={{ fontWeight: 800, color: cor.rosaForte, minHeight: 44 }}
          >
            Ver curvas
          </Button>
        </Stack>
      </Stack>
      <Grade colunas={3} sx={{ gap: { xs: 1, sm: 1.5 }, mt: 1.5 }}>
        {adesivos.map((m) => (
          <Box
            key={m.id}
            component="button"
            type="button"
            onClick={() => ir('curvas', m.indicador)}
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
      {ganho && (
        <Typography variant="body2" sx={{ mt: 1.5, textAlign: 'center', color: cor.tintaSuave }}>
          {ganho.verbo} {ganho.quanto && <b>{ganho.quanto}</b>}
          {ganho.resto}
        </Typography>
      )}
      {resumo.alertas.map((al) => (
        <Alert
          key={al.codigo + (al.indicador ?? '')}
          severity={al.nivel === 'ATENCAO' ? 'warning' : 'info'}
          action={
            registrar && al.codigo === PESAGEM_ATRASADA ? (
              <Button color="inherit" size="small" onClick={registrar} sx={{ minHeight: 44, fontWeight: 800 }}>
                Registrar
              </Button>
            ) : undefined
          }
          sx={{ mt: 1, borderRadius: 4 }}
        >
          <strong>{al.titulo}.</strong> {al.texto}
        </Alert>
      ))}
    </Box>
  );
}
