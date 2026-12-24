import type { ChangeEvent, FocusEvent, SyntheticEvent } from 'react';
import { TextField, type TextFieldProps } from '@mui/material';

interface CampoDeDataOuHoraProps extends Pick<TextFieldProps, 'label' | 'value' | 'required' | 'error' | 'helperText'> {
  type: 'date' | 'time';
  min?: string;
  incompleto: boolean;
  avisoDeIncompleto: string;
  aoMudar: (valor: string) => void;
  aoConferir: (incompleto: boolean) => void;
}

const ficouPelaMetade = (e: SyntheticEvent<HTMLInputElement>) => e.currentTarget.validity.badInput;

export function CampoDeDataOuHora({
  min,
  incompleto,
  avisoDeIncompleto,
  error,
  helperText,
  aoMudar,
  aoConferir,
  ...campo
}: Readonly<CampoDeDataOuHoraProps>) {
  const limparSeCompletou = (e: SyntheticEvent<HTMLInputElement>) => {
    if (incompleto && !ficouPelaMetade(e)) aoConferir(false);
  };
  return (
    <TextField
      {...campo}
      fullWidth
      error={incompleto || error}
      helperText={incompleto ? avisoDeIncompleto : helperText}
      slotProps={{
        inputLabel: { shrink: true },
        htmlInput: {
          min,
          onChange: (e: ChangeEvent<HTMLInputElement>) => {
            aoMudar(e.currentTarget.value);
            limparSeCompletou(e);
          },
          onKeyUp: limparSeCompletou,
          onBlur: (e: FocusEvent<HTMLInputElement>) => aoConferir(ficouPelaMetade(e)),
        },
      }}
    />
  );
}
