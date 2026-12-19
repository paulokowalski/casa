import { Alert, Box, Button, Typography, Stack } from '@mui/material';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import { cor, sombraTinta } from '../estilo';
import { cm, dataCurta, gramas, kg, percentil } from '../formato';
import type { Crianca, Faixa, Resumo } from '../../../types/crescimento';
import type { PropsAba } from '..';
import { Grade } from '../../../components/ui/Grade';
import { semMovimento, titulo } from './estilo';

/** Valor mínimo → objeto do mesmo peso (kg). Vale o último cujo mínimo o valor alcança. */
const PESO_COMO: [number, string][] = [
  [0, 'um melão'],
  [2.8, 'um gatinho'],
  [4.5, 'um saco de arroz de 5 kg'],
  [6, 'uma melancia pequena'],
  [7.5, 'uma melancia'],
  [9.5, 'um cachorrinho beagle'],
  [12, 'uma abóbora gigante'],
  [15, 'um pneu de carro'],
  [19, 'um galão de água de 20 litros'],
];

/** Valor mínimo → objeto do mesmo tamanho (cm). */
const ALTURA_COMO: [number, string][] = [
  [0, 'um ursinho de pelúcia'],
  [60, 'um violão infantil'],
  [72, 'um violão'],
  [85, 'uma cadeira'],
  [95, 'um pinguim-imperador'],
  [110, 'um canguru pequeno'],
];

function como(tabela: [number, string][], valor: number) {
  return tabela.reduce((achado, [min, txt]) => (valor >= min ? txt : achado), tabela[0][1]);
}

const FAIXA_COR: Record<Faixa, string> = {
  ABAIXO: cor.amareloForte,
  LIMITE_INFERIOR: cor.amareloForte,
  ESPERADA: cor.mentaForte,
  LIMITE_SUPERIOR: cor.amareloForte,
  ACIMA: cor.amareloForte,
};

const Melancia = () => (
  <svg viewBox="0 0 64 64" width="100%" height="100%" aria-hidden>
    <path d="M6 22 a26 26 0 0 0 52 0 z" fill="#34a853" />
    <path d="M10 22 a22 22 0 0 0 44 0 z" fill="#c8f2c0" />
    <path d="M13 22 a19 19 0 0 0 38 0 z" fill="#f472a8" />
    {[
      [24, 30],
      [32, 35],
      [40, 30],
      [28, 40],
      [36, 40],
    ].map(([x, y]) => (
      <ellipse key={`${x}-${y}`} cx={x} cy={y} rx="1.6" ry="2.6" fill={cor.sobrePastel} />
    ))}
  </svg>
);

const Regua = () => (
  <svg viewBox="0 0 64 64" width="100%" height="100%" aria-hidden>
    <rect x="22" y="4" width="18" height="56" rx="3" fill={cor.amarelo} />
    {Array.from({ length: 9 }, (_, k) => (
      <line
        key={k}
        x1="22"
        x2={k % 2 ? 29 : 33}
        y1={9 + k * 6}
        y2={9 + k * 6}
        stroke={cor.amareloForte}
        strokeWidth="2"
        strokeLinecap="round"
      />
    ))}
    <path d="M44 14 l14 -5 v10 z" fill="#f472a8" />
  </svg>
);

const Cabeca = () => (
  <svg viewBox="0 0 64 64" width="100%" height="100%" aria-hidden>
    <circle cx="32" cy="36" r="20" fill="#f6d2b8" />
    <ellipse cx="32" cy="26" rx="26" ry="8" fill="none" stroke={cor.lilasForte} strokeWidth="3" strokeDasharray="4 4" />
    <circle cx="25" cy="38" r="2.2" fill={cor.sobrePastel} />
    <circle cx="39" cy="38" r="2.2" fill={cor.sobrePastel} />
    <path d="M27 45 q5 5 10 0" stroke="#7a3b4f" strokeWidth="2.4" fill="none" strokeLinecap="round" />
  </svg>
);
export function Medidas({ resumo, crianca, ir }: Readonly<{ resumo: Resumo; crianca: Crianca; ir: PropsAba['ir'] }>) {
  const { PESO: peso, COMPRIMENTO: altura, PERIMETRO: cabeca } = resumo.ultimas;
  const adesivos = [
    {
      id: 'peso',
      rotulo: 'Peso',
      u: peso,
      valor: peso ? kg(peso.valor) : '–',
      frase: peso ? `do peso de ${como(PESO_COMO, peso.valor)}` : 'ainda sem pesagem',
      fundo: cor.rosaClaro,
      tinta: cor.rosaForte,
      desenho: <Melancia />,
    },
    {
      id: 'altura',
      rotulo: 'Altura',
      u: altura,
      valor: altura ? cm(altura.valor) : '–',
      frase: altura ? `do tamanho de ${como(ALTURA_COMO, altura.valor)}` : 'ainda sem medida',
      fundo: cor.azulClaro,
      tinta: cor.azulForte,
      desenho: <Regua />,
    },
    {
      id: 'cabeca',
      rotulo: 'Cabeça',
      u: cabeca,
      valor: cabeca ? cm(cabeca.valor) : '–',
      frase:
        cabeca && crianca.perimetroNascerCm != null && cabeca.valor > crianca.perimetroNascerCm
          ? `cresceu ${cm(cabeca.valor - crianca.perimetroNascerCm)} desde que nasceu`
          : cabeca
            ? 'perímetro da cabeça'
            : 'ainda sem medida',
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
                textTransform: 'uppercase',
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
                {[percentil(m.u.percentil), dataCurta(m.u.data, false)].filter(Boolean).join(' · ')}
              </Box>
            )}
          </Box>
        ))}
      </Grade>
      {resumo.ganhoPeso && (
        <Typography variant="body2" sx={{ mt: 1.5, textAlign: 'center', color: cor.tintaSuave }}>
          Ganhou <b>{gramas(resumo.ganhoPeso.gramas)}</b> em {resumo.ganhoPeso.dias} dias (
          {Math.round(resumo.ganhoPeso.gramasPorDia)} g/dia
          {resumo.ganhoPeso.esperadoMinimo != null &&
            `; o esperado nesta idade é ${resumo.ganhoPeso.esperadoMinimo}–${resumo.ganhoPeso.esperadoMaximo} g/dia`}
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
