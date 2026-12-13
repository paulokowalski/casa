import { modoDaPagina } from './escolhaTema';

/** Modo desta carga da página (claro ou escuro), escolhido pelo usuário no menu da conta. */
export const escuro = modoDaPagina === 'escuro';

/**
 * Duas paletas no estilo Google (Material 3), com a mesma escala nas duas para as telas não saberem do modo:
 * gray 25–100 são fundos sutis, 200–300 bordas, 400–500 texto apagado, 600–900 texto.
 * Nas cores de estado, 50 é o fundo, 200 a borda, 500–600 a cor e 700 o texto sobre o fundo 50.
 * brand 50 é o fundo "tonal" (item ativo do menu), 600 a cor principal e 700 o texto sobre o tonal.
 */
const ESCURO = {
  brand: {
    50: '#0f3a5c',
    100: '#004a77',
    200: '#2b5a8a',
    300: '#7cacf8',
    500: '#8ab4f8',
    600: '#a8c7fa',
    700: '#c2e7ff',
  },
  gray: {
    25: '#1b1c1d',
    50: '#232425',
    100: '#2b2c2e',
    200: '#37393b',
    300: '#444746',
    400: '#6f7275',
    500: '#9aa0a6',
    600: '#c4c7c5',
    700: '#d3d6d4',
    800: '#e3e3e3',
    900: '#ececec',
  },
  success: { 50: '#163323', 200: '#25603c', 500: '#4fd18b', 600: '#6dd58c', 700: '#a8f0bd' },
  warning: { 50: '#352e1a', 200: '#6b5420', 500: '#f5b94a', 600: '#fdd663', 700: '#ffe2a6' },
  error: { 50: '#41201f', 200: '#7a3433', 500: '#ff8a80', 600: '#f2b8b5', 700: '#ffdad6' },
  info: { 50: '#162b45', 200: '#2f4a7a', 500: '#6fa4ff', 600: '#8ab4f8', 700: '#c2e7ff' },
  violet: { 50: '#2f2a4a', 200: '#4d4380', 500: '#a48bff', 600: '#c7b8ff', 700: '#e1d8ff' },
};

const CLARO: typeof ESCURO = {
  brand: {
    50: '#d3e3fd',
    100: '#c2d7fb',
    200: '#a8c7fa',
    300: '#4c8df6',
    500: '#1a73e8',
    600: '#0b57d0',
    700: '#041e49',
  },
  gray: {
    25: '#f8fafd',
    50: '#f0f4f9',
    100: '#e9eef6',
    200: '#dde3ea',
    300: '#c4c7c5',
    400: '#8e918f',
    500: '#5f6368',
    600: '#444746',
    700: '#3c4043',
    800: '#2d2f31',
    900: '#1f1f1f',
  },
  success: { 50: '#e6f4ea', 200: '#a8dab5', 500: '#1e8e3e', 600: '#146c2e', 700: '#0d652d' },
  warning: { 50: '#fef7e0', 200: '#fdd663', 500: '#e37400', 600: '#b06000', 700: '#7a4100' },
  error: { 50: '#fce8e6', 200: '#f6aea9', 500: '#d93025', 600: '#b3261e', 700: '#8c1d18' },
  info: { 50: '#e8f0fe', 200: '#aecbfa', 500: '#1a73e8', 600: '#0b57d0', 700: '#174ea6' },
  violet: { 50: '#f3e8fd', 200: '#d7aefb', 500: '#9334e6', 600: '#7627bb', 700: '#681da8' },
};

const cores = escuro ? ESCURO : CLARO;

export const palette = {
  ...cores,
  /** Painel escuro da tela de entrada (igual nos dois modos). */
  sidebar: {
    bg: '#101014',
    hover: '#1c1c23',
    active: '#2a2740',
    text: '#e8e6f0',
    textMuted: '#8f8ca0',
    textActive: '#ffffff',
    accent: '#b8a4ff',
  },
  white: '#ffffff',
} as const;

/**
 * Séries dos gráficos, sempre nesta ordem. As 5 primeiras são as cores do Crescimento, conferidas para
 * daltonismo sobre o fundo escuro; da 6ª em diante só para listas longas (o ideal é agrupar em "Outros").
 */
export const chartPalette = [
  '#e0609a',
  '#4a86f0',
  '#b88518',
  '#8f6ff0',
  '#1fa57a',
  '#8f8ca0',
  '#d9733a',
  '#2b9fb3',
  '#c75bd1',
  '#7a8f2e',
];

export const surface = {
  background: escuro ? '#131314' : '#f8fafd',
  paper: escuro ? '#1e1f20' : '#ffffff',
  subtle: palette.gray[50],
  border: palette.gray[200],
  borderStrong: palette.gray[300],
} as const;

export const text = {
  primary: palette.gray[900],
  secondary: palette.gray[600],
  muted: palette.gray[500],
  /** Texto sobre as cores sólidas do tema (botão principal, selo sólido). */
  inverse: escuro ? '#062e6f' : '#ffffff',
} as const;

/** Tinta escura sobre as cores vivas dos assuntos e do mascote (igual nos dois modos). */
export const tinta = '#17171c';

export const radius = { sm: 6, md: 10, lg: 16, xl: 20, pill: 999 } as const;

export const shadow = {
  xs: escuro ? '0 1px 2px rgba(0, 0, 0, 0.3)' : '0 1px 2px rgba(60, 64, 67, 0.12)',
  sm: escuro
    ? '0 1px 3px rgba(0, 0, 0, 0.4), 0 1px 2px rgba(0, 0, 0, 0.3)'
    : '0 1px 2px rgba(60, 64, 67, 0.15), 0 1px 3px 1px rgba(60, 64, 67, 0.08)',
  md: escuro ? '0 6px 12px -4px rgba(0, 0, 0, 0.5)' : '0 2px 6px 2px rgba(60, 64, 67, 0.12)',
  lg: escuro ? '0 14px 30px -10px rgba(0, 0, 0, 0.65)' : '0 4px 8px 3px rgba(60, 64, 67, 0.15)',
  focus: `0 0 0 4px ${palette.brand[100]}`,
} as const;

/**
 * Dicas (tooltips) de todo o sistema: as do MUI, as dos gráficos e as personalizadas. Fundo um tom acima dos
 * cartões, com borda, para se destacar sobre eles; texto claro com bom contraste.
 */
export const dica = {
  // no claro a dica é clara, para os textos coloridos de dentro (text.*, tones.*.fg) continuarem legíveis
  fundo: escuro ? palette.gray[200] : surface.paper,
  borda: escuro ? palette.gray[300] : palette.gray[200],
  texto: palette.gray[900],
  textoSuave: palette.gray[600],
  sombra: shadow.lg,
} as const;

/** Caixa das dicas personalizadas dos gráficos (content={...} do Recharts). */
export const estiloDica = {
  bgcolor: dica.fundo,
  color: dica.texto,
  border: `1px solid ${dica.borda}`,
  borderRadius: 2.5,
  boxShadow: dica.sombra,
  px: 1.75,
  py: 1.5,
  fontSize: '0.75rem',
} as const;

export const layout = {
  sidebarWidth: 256,
  railWidth: 80,
  topBarHeight: 64,
  mobileTopBarHeight: 64,
  bottomNavHeight: 80,
  contentMaxWidth: 1320,
} as const;

/** Texto que quebra em até `n` linhas e termina em reticências, em vez de cortar numa linha só. */
export const ateLinhas = (n: number) =>
  ({
    display: '-webkit-box',
    WebkitLineClamp: n,
    WebkitBoxOrient: 'vertical',
    overflow: 'hidden',
    overflowWrap: 'anywhere',
  }) as const;

export const fontFamily = "'Inter Variable', 'Inter', Roboto, 'Segoe UI', Arial, sans-serif";
/** Títulos arredondados (os mesmos do Crescimento). */
export const fontFamilyTitulo = "'Baloo 2 Variable', 'Inter Variable', 'Segoe UI', Roboto, Arial, sans-serif";

export type Tone = 'brand' | 'success' | 'warning' | 'error' | 'info' | 'violet' | 'neutral';

export const tones: Record<Tone, { bg: string; border: string; fg: string; solid: string }> = {
  brand: { bg: palette.brand[50], border: palette.brand[200], fg: palette.brand[700], solid: palette.brand[600] },
  success: {
    bg: palette.success[50],
    border: palette.success[200],
    fg: palette.success[700],
    solid: palette.success[600],
  },
  warning: {
    bg: palette.warning[50],
    border: palette.warning[200],
    fg: palette.warning[700],
    solid: palette.warning[600],
  },
  error: { bg: palette.error[50], border: palette.error[200], fg: palette.error[700], solid: palette.error[600] },
  info: { bg: palette.info[50], border: palette.info[200], fg: palette.info[700], solid: palette.info[600] },
  violet: { bg: palette.violet[50], border: palette.violet[200], fg: palette.violet[700], solid: palette.violet[600] },
  neutral: { bg: palette.gray[50], border: palette.gray[200], fg: palette.gray[700], solid: palette.gray[500] },
};

/** Cor de cada assunto do menu: ícones, títulos dos grupos, item ativo e a etiqueta do assunto no topo da tela. */
export const corDoAssunto = {
  inicio: '#a98bff',
  financas: '#ff5c9a',
  casa: '#ffb020',
  familia: '#2ed3b7',
  admin: '#4d9fff',
} as const;

/** Animações (keyframes globais no tema). Com "reduzir movimento" no sistema, o tema desliga todas. */
export const curva = {
  suave: 'cubic-bezier(.2,.8,.2,1)',
  mola: 'cubic-bezier(.3,1.5,.5,1)',
  deslize: 'cubic-bezier(.3,1.4,.5,1)',
} as const;

export const duracao = { rapida: 160, media: 280, entrada: 520, numeros: 1200, grafico: 900 } as const;

export const animacao = {
  entrada: `casa-sobe ${duracao.entrada}ms ${curva.suave} backwards`,
  flutua: 'casa-flutua 3.2s ease-in-out infinite',
  mola: `transform .35s ${curva.mola}, background-color .25s ease, color .25s ease`,
  levanta: `transform .35s ${curva.mola}, box-shadow .3s ease, border-color .3s ease`,
  pulso: 'casa-pulso 2s ease-out infinite',
  brilho: 'casa-brilho 1.4s linear infinite',
} as const;

/** Entrada em cascata: cada filho começa um pouco depois do anterior. */
export function cascata(passoMs = 70, filhos = 12) {
  return Object.fromEntries(
    Array.from({ length: filhos }, (_, i) => [`&:nth-of-type(${i + 1})`, { animationDelay: `${i * passoMs}ms` }]),
  );
}

/** Cartão que levanta ao passar o mouse e encolhe um pouco ao tocar. */
export const levantaAoPassar = {
  transition: animacao.levanta,
  '@media (hover: hover)': {
    '&:hover': { transform: 'translateY(-4px)', boxShadow: shadow.lg },
  },
  '&:active': { transform: 'scale(.98)' },
} as const;
