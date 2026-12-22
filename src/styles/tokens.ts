import { modoDaPagina } from './escolhaTema';

/** Modo desta carga da página (claro ou escuro), escolhido pelo usuário no menu da conta. */
export const escuro = modoDaPagina === 'escuro';

/**
 * gray 25–100 são fundos sutis, 200–300 bordas, 400–500 texto apagado, 600–900 texto.
 * Nas cores de estado, 50 é o fundo, 200 a borda, 500–600 a cor e 700 o texto sobre o fundo 50.
 * brand 50 é o fundo "tonal" (item ativo do menu), 600 a cor principal e 700 o texto sobre o tonal.
 */
const ESCURO = {
  brand: {
    50: '#10294a',
    100: '#153a66',
    200: '#1f5290',
    300: '#3d8fe8',
    500: '#2b94ff',
    600: '#4aa3ff',
    700: '#9fd0ff',
  },
  gray: {
    25: '#1f2024',
    50: '#2d2e33',
    100: '#35363b',
    200: '#404147',
    300: '#515258',
    400: '#74757c',
    500: '#9d9da6',
    600: '#b4b4bc',
    700: '#d1d1d6',
    800: '#e5e5ea',
    900: '#ffffff',
  },
  success: { 50: '#12301c', 200: '#1f5c34', 500: '#30d158', 600: '#30d158', 700: '#8be9a5' },
  warning: { 50: '#352611', 200: '#6b4a17', 500: '#ff9f0a', 600: '#ffb340', 700: '#ffd699' },
  error: { 50: '#3a1719', 200: '#74292d', 500: '#ff453a', 600: '#ff6961', 700: '#ffb3ae' },
  info: { 50: '#10294a', 200: '#1f5290', 500: '#2b94ff', 600: '#4aa3ff', 700: '#9fd0ff' },
  violet: { 50: '#2d1c3b', 200: '#59357a', 500: '#b765e6', 600: '#cf8ff5', 700: '#e5c4fb' },
};

const CLARO: typeof ESCURO = {
  brand: {
    50: '#e3effd',
    100: '#cfe3fc',
    200: '#a6cdfa',
    300: '#4a9bf5',
    500: '#0a7aeb',
    600: '#0068d9',
    700: '#00458f',
  },
  gray: {
    25: '#fafafc',
    50: '#f2f2f7',
    100: '#e9e9ee',
    200: '#e2e2e7',
    300: '#c7c7cc',
    400: '#8e8e93',
    500: '#6a6a70',
    600: '#5c5c63',
    700: '#3a3a3c',
    800: '#242426',
    900: '#000000',
  },
  success: { 50: '#e5f6e9', 200: '#a9deb7', 500: '#28a745', 600: '#1c7c36', 700: '#14602a' },
  warning: { 50: '#fff3e0', 200: '#fbd096', 500: '#e07b00', 600: '#a85a00', 700: '#7d4300' },
  error: { 50: '#fdeaec', 200: '#f5b1b8', 500: '#e0303f', 600: '#c91d2c', 700: '#99141f' },
  info: { 50: '#e3effd', 200: '#a6cdfa', 500: '#0a7aeb', 600: '#0068d9', 700: '#00458f' },
  violet: { 50: '#f5ebfc', 200: '#dcb8f2', 500: '#a550d8', 600: '#8a35c0', 700: '#65238f' },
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
    textMuted: '#b4b2c6',
    textActive: '#ffffff',
    accent: '#b8a4ff',
  },
  white: '#ffffff',
} as const;

export const chartPalette = [
  '#0a7aff',
  '#e07800',
  '#a550d8',
  '#1c9d6c',
  '#5a61de',
  '#8e8e93',
  '#e0457b',
  '#2b9fb3',
  '#a2845e',
  '#7a8f2e',
];

export const ceuDeNoite = 'linear-gradient(178deg, #070b1f 0%, #141b41 55%, #3a3566 100%)';

export const surface = {
  background: escuro ? '#1a1b1f' : '#f2f2f7',
  paper: escuro ? '#25262a' : '#ffffff',
  menu: escuro ? '#202125' : '#e9e9ef',
  subtle: palette.gray[50],
  border: palette.gray[200],
  borderStrong: palette.gray[300],
} as const;

export const text = {
  primary: palette.gray[900],
  secondary: palette.gray[600],
  muted: palette.gray[500],
  /** Texto sobre as cores sólidas do tema (botão principal, selo sólido). */
  inverse: escuro ? '#001a33' : '#ffffff',
} as const;

/** Tinta escura sobre as cores vivas dos assuntos e do mascote (igual nos dois modos). */
export const tinta = '#17171c';

export const radius = { sm: 8, md: 10, lg: 22, xl: 26, pill: 999 } as const;

export const shadow = {
  xs: escuro ? '0 1px 2px rgba(0, 0, 0, 0.3)' : '0 1px 3px rgba(0, 0, 0, 0.06)',
  sm: escuro ? '0 1px 3px rgba(0, 0, 0, 0.4), 0 1px 2px rgba(0, 0, 0, 0.3)' : '0 2px 6px rgba(0, 0, 0, 0.1)',
  md: escuro ? '0 6px 12px -4px rgba(0, 0, 0, 0.5)' : '0 6px 18px -4px rgba(0, 0, 0, 0.12)',
  lg: escuro ? '0 14px 34px -8px rgba(0, 0, 0, 0.7)' : '0 10px 34px -6px rgba(0, 0, 0, 0.16)',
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

export const alvoDeToque = 44;

export const layout = {
  sidebarWidth: 256,
  railWidth: 80,
  topBarHeight: 64,
  mobileTopBarHeight: 64,
  bottomNavHeight: 80,
  fabHeight: 52,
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

export const fontFamily = "'Inter Variable', 'Inter', -apple-system, 'Segoe UI', Roboto, Arial, sans-serif";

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
  inicio: '#5e5ce6',
  financas: '#e8305a',
  casa: '#e07b00',
  familia: '#0a9389',
  admin: '#0a78e8',
} as const;

export const corDoIcone: Record<Tone, string> = {
  brand: '#0a78e8',
  success: '#1c8a3c',
  warning: '#e07b00',
  error: '#d01f2e',
  info: '#0a9389',
  violet: '#5e5ce6',
  neutral: '#75757b',
};

export const azulDeAcao = { fundo: '#0071e3', fundoAoPassar: '#0064c8', texto: '#ffffff' } as const;

export const preenchimento = {
  normal: escuro ? 'rgba(120, 120, 128, 0.32)' : 'rgba(120, 120, 128, 0.14)',
  aoPassar: escuro ? 'rgba(120, 120, 128, 0.44)' : 'rgba(120, 120, 128, 0.22)',
  selecionado: escuro ? '#696a72' : '#ffffff',
} as const;

export const vidro = {
  backgroundColor: escuro ? 'rgba(53, 54, 59, 0.78)' : 'rgba(255, 255, 255, 0.78)',
  backdropFilter: 'blur(22px) saturate(1.8)',
  WebkitBackdropFilter: 'blur(22px) saturate(1.8)',
} as const;

export const vidroDoTopo = {
  ...vidro,
  backgroundColor: escuro ? 'rgba(26, 27, 31, 0.78)' : 'rgba(242, 242, 247, 0.78)',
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
    '&:hover': { transform: 'translateY(-2px)', boxShadow: shadow.lg },
  },
  '&:active': { transform: 'scale(.98)' },
} as const;
