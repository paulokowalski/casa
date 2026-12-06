import { Button, CircularProgress, type ButtonProps } from '@mui/material';

export interface BotaoComEsperaProps extends ButtonProps {
  /** Enquanto true, o botão fica desabilitado e mostra o indicador de espera no lugar do ícone. */
  ocupado?: boolean;
}

/** Botão que dispara uma ação demorada (salvar, confirmar, exportar): enquanto ocupado, fica desabilitado e com o indicador de espera. */
export function BotaoComEspera({
  ocupado = false,
  disabled,
  startIcon,
  variant = 'contained',
  ...resto
}: Readonly<BotaoComEsperaProps>) {
  return (
    <Button
      variant={variant}
      disabled={ocupado || disabled}
      startIcon={ocupado ? <CircularProgress size={16} color="inherit" /> : startIcon}
      {...resto}
    />
  );
}
