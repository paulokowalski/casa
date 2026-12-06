import { palette } from '../../styles/tokens';

/** Atalho da busca rápida, como aparece no botão (⌘K no Mac e no iPhone). */
export const ATALHO = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘K' : 'Ctrl K';

/** Contorno de foco do teclado nos itens do menu escuro. */
export const foco = { '&:focus-visible': { outline: `2px solid ${palette.sidebar.accent}`, outlineOffset: 2 } };

/** Última tela aberta de cada assunto, para a barra do celular voltar a ela. */
export const ultimaDoAssunto = new Map<string, string>();
