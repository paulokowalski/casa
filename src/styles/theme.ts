import { createTheme } from '@mui/material/styles';
import {
  alvoDeToque,
  azulDeAcao,
  dica,
  escuro,
  fontFamily,
  palette,
  preenchimento,
  radius,
  shadow,
  surface,
  text,
  tones,
  vidro,
} from './tokens';

const alturaDeToque = { '@media (pointer: coarse)': { minHeight: alvoDeToque } };
const ladosDeToque = { '@media (pointer: coarse)': { minWidth: alvoDeToque, minHeight: alvoDeToque } };

const botaoAzul = {
  backgroundColor: azulDeAcao.fundo,
  color: azulDeAcao.texto,
  '&:hover': { backgroundColor: azulDeAcao.fundoAoPassar },
};

export const theme = createTheme({
  breakpoints: {
    values: { xs: 0, sm: 600, md: 900, lg: 1200, xl: 1536 },
  },
  palette: {
    mode: escuro ? 'dark' : 'light',
    primary: {
      main: palette.brand[600],
      light: palette.brand[500],
      dark: palette.brand[700],
      contrastText: text.inverse,
    },
    secondary: { main: palette.gray[700] },
    success: { main: palette.success[600], light: palette.success[50], dark: palette.success[700] },
    warning: { main: palette.warning[600], light: palette.warning[50], dark: palette.warning[700] },
    error: { main: palette.error[600], light: palette.error[50], dark: palette.error[700] },
    info: { main: palette.info[600], light: palette.info[50], dark: palette.info[700] },
    background: { default: surface.background, paper: surface.paper },
    text: { primary: text.primary, secondary: text.secondary, disabled: palette.gray[400] },
    divider: surface.border,
    grey: palette.gray,
  },
  shape: { borderRadius: radius.md },
  typography: {
    fontFamily,
    fontSize: 14,
    h1: { fontSize: '2.125rem', fontWeight: 700, lineHeight: 1.15, letterSpacing: '-0.028em' },
    h2: { fontSize: '1.75rem', fontWeight: 700, lineHeight: 1.15, letterSpacing: '-0.026em' },
    h3: { fontSize: '1.375rem', fontWeight: 700, lineHeight: 1.25, letterSpacing: '-0.022em' },
    h4: { fontSize: '1.25rem', fontWeight: 700, lineHeight: 1.3, letterSpacing: '-0.02em' },
    h5: { fontSize: '1.125rem', fontWeight: 700, lineHeight: 1.35, letterSpacing: '-0.018em' },
    h6: { fontSize: '0.9375rem', fontWeight: 600, lineHeight: 1.45 },
    subtitle1: { fontSize: '0.9375rem', fontWeight: 500 },
    subtitle2: { fontSize: '0.8125rem', fontWeight: 500, color: text.secondary },
    body1: { fontSize: '0.875rem', lineHeight: 1.5 },
    body2: { fontSize: '0.8125rem', lineHeight: 1.5 },
    caption: { fontSize: '0.75rem', color: text.muted },
    overline: { fontSize: '0.6875rem', fontWeight: 600, letterSpacing: '0.06em' },
    button: { textTransform: 'none', fontWeight: 600, fontSize: '0.875rem' },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        html: {
          WebkitFontSmoothing: 'antialiased',
          MozOsxFontSmoothing: 'grayscale',
          colorScheme: escuro ? 'dark' : 'light',
        },
        body: {
          backgroundColor: surface.background,
          fontOpticalSizing: 'auto',
          letterSpacing: '-0.011em',
        },
        '*, *::before, *::after': { boxSizing: 'border-box' },
        '::selection': { backgroundColor: palette.brand[100] },
        // Sem scale: o Recharts mede a escala do container (largura real ÷ offsetWidth) e, com o conteúdo encolhido
        // pela animação, o Safari entrava num ciclo de atualizações (React #185) nos gráficos de todas as telas.
        '@keyframes casa-sobe': { from: { opacity: 0, transform: 'translateY(14px)' } },
        '@keyframes casa-flutua': { '50%': { transform: 'translateY(-3px) rotate(4deg)' } },
        '@keyframes casa-gira': { to: { transform: 'rotate(360deg)' } },
        '@keyframes casa-pulo': {
          '0%, 100%': { transform: 'translateY(0)' },
          '30%': { transform: 'translateY(-16%) scaleY(1.04)' },
          '55%': { transform: 'translateY(0) scaleY(.94)' },
        },
        '@keyframes casa-treme': { '25%': { transform: 'translateX(-2%)' }, '75%': { transform: 'translateX(2%)' } },
        '@keyframes casa-respira': { '50%': { transform: 'translateY(1.5%) scaleY(.98)' } },
        '@keyframes casa-pisca': { '0%, 90%, 100%': { transform: 'scaleY(1)' }, '94%': { transform: 'scaleY(.1)' } },
        '@keyframes casa-fumaca': {
          from: { transform: 'translateY(0) scale(.6)', opacity: 0 },
          '30%': { opacity: 0.75 },
          to: { transform: 'translateY(-26px) scale(1.5)', opacity: 0 },
        },
        '@keyframes casa-pulso': {
          '0%': { boxShadow: `0 0 0 0 ${palette.success[500]}88` },
          '70%': { boxShadow: `0 0 0 10px ${palette.success[500]}00` },
          '100%': { boxShadow: `0 0 0 0 ${palette.success[500]}00` },
        },
        '@keyframes casa-brilho': { from: { backgroundPosition: '-240px 0' }, to: { backgroundPosition: '240px 0' } },
        '@keyframes casa-confete': {
          '0%': { transform: 'translate(0, 0) rotate(0)', opacity: 1 },
          '80%': { opacity: 1 },
          '100%': { transform: 'translate(var(--dx), var(--dy)) rotate(var(--giro))', opacity: 0 },
        },
        '@keyframes casa-cresce-y': { from: { transform: 'scaleY(0)' } },
        '@keyframes casa-cresce-x': { from: { transform: 'scaleX(0)' } },

        '@media (prefers-reduced-motion: reduce)': {
          '*, *::before, *::after': {
            animationDuration: '0.01ms !important',
            animationIterationCount: '1 !important',
            transitionDuration: '0.01ms !important',
          },
        },
      },
    },
    MuiTypography: {
      styleOverrides: {
        root: {
          variants: [
            { props: { color: 'text.secondary' }, style: { color: text.secondary } },
            { props: { color: 'text.primary' }, style: { color: text.primary } },
          ],
        },
      },
    },
    MuiButtonBase: { styleOverrides: { root: { fontFamily } } },
    MuiPaper: {
      defaultProps: { elevation: 0 },
      styleOverrides: { root: { backgroundImage: 'none' } },
    },
    MuiCard: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: { border: 'none', borderRadius: radius.lg, boxShadow: 'none' },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: { borderRadius: radius.pill, minHeight: 40, paddingInline: 20, fontWeight: 600, ...alturaDeToque },
        sizeSmall: { minHeight: 32, paddingInline: 14, fontSize: '0.8125rem', ...alturaDeToque },
        outlined: {
          borderColor: 'transparent',
          color: palette.brand[600],
          backgroundColor: preenchimento.normal,
          '&:hover': { borderColor: 'transparent', backgroundColor: preenchimento.aoPassar },
          variants: [{ props: { color: 'error' }, style: { color: palette.error[600] } }],
        },
        text: { '&:hover': { backgroundColor: palette.brand[50] } },
        contained: { variants: [{ props: { color: 'primary' }, style: botaoAzul }] },
      },
    },
    MuiIconButton: {
      styleOverrides: {
        root: {
          borderRadius: radius.pill,
          color: palette.gray[600],
          '&:hover': { backgroundColor: preenchimento.normal },
          ...ladosDeToque,
        },
      },
    },
    MuiFab: {
      styleOverrides: {
        root: { boxShadow: shadow.md, borderRadius: radius.pill },
        primary: botaoAzul,
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: radius.md,
          backgroundColor: surface.paper,
          ...alturaDeToque,
          '& .MuiOutlinedInput-notchedOutline': { borderColor: surface.borderStrong },
          '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: palette.gray[400] },
          '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: palette.brand[300], borderWidth: 1 },
          '&.Mui-focused': { boxShadow: shadow.focus },
        },
        input: { '&::placeholder': { color: palette.gray[500], opacity: 1 } },
      },
    },
    // iPhone dá zoom ao focar campo com fonte < 16px, e no PWA o zoom fica preso (tela cortada após o login)
    MuiInputBase: { styleOverrides: { root: { '@media (pointer: coarse)': { fontSize: 16 } } } },
    MuiInputLabel: { styleOverrides: { root: { color: text.secondary } } },
    MuiSelect: {
      defaultProps: {
        MenuProps: {
          anchorOrigin: { vertical: 'bottom', horizontal: 'left' },
          transformOrigin: { vertical: 'top', horizontal: 'left' },
          slotProps: {
            paper: {
              sx: {
                mt: 0.5,
                boxShadow: shadow.lg,
              },
            },
          },
        },
      },
    },
    MuiMenuItem: {
      styleOverrides: { root: { fontSize: '0.9375rem', minHeight: 40, marginInline: 6, borderRadius: radius.md } },
    },
    MuiPopover: {
      styleOverrides: {
        paper: { ...vidro, borderRadius: 16, boxShadow: shadow.lg, border: `1px solid ${surface.border}` },
      },
    },
    MuiToggleButtonGroup: {
      styleOverrides: {
        root: { backgroundColor: preenchimento.normal, borderRadius: 11, padding: 3, gap: 2 },
      },
    },
    MuiCheckbox: { styleOverrides: { root: ladosDeToque } },
    MuiToggleButton: {
      styleOverrides: {
        root: {
          border: 0,
          textTransform: 'none',
          fontWeight: 500,
          color: text.primary,
          ...alturaDeToque,
          '&.MuiToggleButtonGroup-grouped': { borderRadius: 9, margin: 0, border: 0 },
          '&.Mui-selected, &.Mui-selected:hover': {
            backgroundColor: preenchimento.selecionado,
            color: text.primary,
            fontWeight: 600,
            boxShadow: shadow.sm,
          },
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          borderRadius: radius.pill,
          fontWeight: 500,
          variants: [
            {
              props: { variant: 'outlined', color: 'default' },
              style: { borderColor: 'transparent', backgroundColor: preenchimento.normal },
            },
            {
              props: { variant: 'filled', color: 'primary' },
              style: { ...botaoAzul, '&.MuiChip-clickable:hover': botaoAzul['&:hover'] },
            },
            { props: { clickable: true }, style: alturaDeToque },
          ],
        },
        sizeSmall: { height: 24, fontSize: '0.75rem' },
      },
    },
    MuiTableContainer: { styleOverrides: { root: { borderRadius: 0 } } },
    MuiTableCell: {
      styleOverrides: {
        root: {
          borderBottom: `1px solid ${surface.border}`,
          fontSize: '0.875rem',
          fontVariantNumeric: 'tabular-nums',
          paddingBlock: 12,
          paddingInline: 16,
        },
        head: {
          backgroundColor: surface.paper,
          color: text.secondary,
          fontWeight: 500,
          fontSize: '0.75rem',
          whiteSpace: 'nowrap',
        },
      },
    },
    MuiTableRow: { styleOverrides: { root: { '&.MuiTableRow-hover:hover': { backgroundColor: palette.gray[50] } } } },
    MuiTablePagination: {
      styleOverrides: { root: { borderTop: 'none', color: text.secondary }, toolbar: { minHeight: 52 } },
    },
    MuiDialog: {
      styleOverrides: {
        paper: { borderRadius: radius.xl, boxShadow: shadow.lg, border: 'none', backgroundImage: 'none' },
        paperFullScreen: {
          borderRadius: 0,
          border: 'none',
          paddingTop: 'env(safe-area-inset-top)',
          paddingBottom: 'env(safe-area-inset-bottom)',
        },
      },
    },
    MuiDialogTitle: {
      styleOverrides: { root: { fontSize: '1.375rem', fontWeight: 700, letterSpacing: '-0.022em', paddingBottom: 8 } },
    },
    MuiDialogContent: { styleOverrides: { dividers: { borderColor: surface.border } } },
    MuiDialogActions: { styleOverrides: { root: { padding: '16px 24px', gap: 8 } } },
    MuiStack: { defaultProps: { useFlexGap: true } },
    MuiTabs: {
      styleOverrides: {
        root: {
          alignSelf: 'flex-start',
          width: 'fit-content',
          maxWidth: '100%',
          minHeight: 0,
          padding: 3,
          borderRadius: 11,
          backgroundColor: preenchimento.normal,
        },
        indicator: {
          height: '100%',
          borderRadius: 9,
          backgroundColor: preenchimento.selecionado,
          boxShadow: shadow.sm,
        },
      },
    },
    MuiTab: {
      styleOverrides: {
        root: ({ theme }) => ({
          textTransform: 'none',
          fontWeight: 500,
          minHeight: 34,
          ...alturaDeToque,
          paddingBlock: 6,
          zIndex: 1,
          color: text.primary,
          '&.Mui-selected': { color: text.primary, fontWeight: 600 },
          [theme.breakpoints.down('sm')]: { minWidth: 0, paddingLeft: 12, paddingRight: 12 },
        }),
      },
    },
    MuiTooltip: {
      defaultProps: { arrow: true },
      styleOverrides: {
        tooltip: {
          backgroundColor: dica.fundo,
          color: dica.texto,
          border: `1px solid ${dica.borda}`,
          boxShadow: dica.sombra,
          fontSize: '0.75rem',
          fontWeight: 500,
          borderRadius: radius.sm,
        },
        arrow: { color: dica.fundo, '&::before': { border: `1px solid ${dica.borda}` } },
      },
    },
    MuiAlert: {
      styleOverrides: {
        root: {
          borderRadius: 16,
          alignItems: 'flex-start',
          variants: (['success', 'info', 'warning', 'error'] as const).map((severity) => ({
            props: { severity, variant: 'standard' },
            style: {
              backgroundColor: tones[severity].bg,
              color: tones[severity].fg,
              '& .MuiAlert-icon': { color: tones[severity].solid },
            },
          })),
        },
      },
    },
    MuiSkeleton: {
      defaultProps: { animation: 'wave' },
      styleOverrides: { root: { backgroundColor: palette.gray[100] } },
    },
    MuiLinearProgress: { styleOverrides: { root: { borderRadius: radius.pill, backgroundColor: palette.gray[100] } } },
  },
});
