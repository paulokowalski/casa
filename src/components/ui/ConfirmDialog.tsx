import type { ReactNode } from 'react';
import { Typography } from '@mui/material';
import { Modal } from './Modal';

import { AcoesDoDialogo } from './AcoesDoDialogo';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: ReactNode;
  confirmLabel?: string;
  destructive?: boolean;
  loading?: boolean;
  /** desabilita só o botão de confirmar (ex.: falta digitar a confirmação) */
  confirmDisabled?: boolean;
  error?: string | null;
  onConfirm: () => void;
  onClose: () => void;
  children?: ReactNode;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirmar',
  destructive,
  loading,
  confirmDisabled,
  error,
  onConfirm,
  onClose,
  children,
}: Readonly<ConfirmDialogProps>) {
  return (
    <Modal
      open={open}
      onClose={loading ? () => undefined : onClose}
      title={title}
      maxWidth="xs"
      actions={
        <AcoesDoDialogo
          onCancelar={onClose}
          color={destructive ? 'error' : 'primary'}
          onClick={onConfirm}
          disabled={confirmDisabled}
          ocupado={loading}
        >
          {confirmLabel}
        </AcoesDoDialogo>
      }
    >
      <Typography component="div" variant="body1">
        {description}
      </Typography>
      {children}
      {error && (
        <Typography color="error" variant="body2" sx={{ mt: 1.5 }} role="alert">
          {error}
        </Typography>
      )}
    </Modal>
  );
}
