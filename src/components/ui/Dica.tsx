import { Tooltip, useMediaQuery, type TooltipProps } from '@mui/material';

/**
 * Dica (Tooltip do MUI) que abre ao passar o mouse ou com o foco do teclado só em aparelhos com mouse. No celular o
 * toque gera um "passar o mouse" falso: a dica abria e ficava por cima do que vinha depois (como o "Desfazer" do
 * aviso). Lá ela abre só ao segurar o dedo.
 */
export function Dica(props: TooltipProps) {
  const comMouse = useMediaQuery('(hover: hover)');
  return <Tooltip disableHoverListener={!comMouse} disableFocusListener={!comMouse} {...props} />;
}
