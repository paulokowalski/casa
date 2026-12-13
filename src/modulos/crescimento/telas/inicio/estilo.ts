import { keyframes } from '@emotion/react';
import { shadow } from '../../../../styles/tokens';
import { cor, fonte } from '../../estilo';

export const flutua = keyframes`50% { transform: translateY(-5px) rotate(-4deg); }`;
export const semMovimento = { '@media (prefers-reduced-motion: reduce)': { animation: 'none', transition: 'none' } };

export const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

export const titulo = { fontFamily: fonte.titulo, fontWeight: 800, lineHeight: 1.1 } as const;

/** Cartão branco arredondado das seções do Início. */
export const cartao = {
  bgcolor: cor.papel,
  borderRadius: '26px',
  p: 2.25,
  boxShadow: shadow.lg,
  display: 'grid',
  gap: 1.5,
  alignContent: 'start',
  minWidth: 0,
} as const;
