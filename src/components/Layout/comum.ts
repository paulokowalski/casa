import { palette } from '../../styles/tokens';

/** Contorno de foco do teclado nos itens do menu. */
export const foco = { '&:focus-visible': { outline: `2px solid ${palette.brand[600]}`, outlineOffset: 2 } };

/** Última tela aberta de cada assunto, para a barra do celular voltar a ela. */
export const ultimaDoAssunto = new Map<string, string>();
