import { useEffect, useState } from 'react';
import { Alert, AlertTitle, Button } from '@mui/material';
import { GOOGLE_PARADO, problemaDoGoogle } from '../../lib/avisos/google';
import { agendaService } from '../../services/agenda';
import type { EstadoGoogle } from '../../types/agenda';

interface FaixaDoGoogleProps {
  versao: number;
  aoConfigurar: () => void;
}

export function FaixaDoGoogle({ versao, aoConfigurar }: Readonly<FaixaDoGoogleProps>) {
  const [estado, setEstado] = useState<EstadoGoogle | null>(null);

  useEffect(() => {
    let ativo = true;
    agendaService
      .google()
      .then((google) => ativo && setEstado(google))
      .catch(() => ativo && setEstado(null));
    return () => {
      ativo = false;
    };
  }, [versao]);

  const problema = problemaDoGoogle(estado, new Date());
  if (problema === null) return null;
  return (
    <Alert
      severity="warning"
      role="status"
      aria-label="Situação do Google Agenda"
      sx={{
        flexWrap: { xs: 'wrap', sm: 'nowrap' },
        '& .MuiAlert-message': { flex: '1 1 0', minWidth: 0 },
        '& .MuiAlert-action': { width: { xs: '100%', sm: 'auto' }, justifyContent: 'flex-end' },
      }}
      action={
        <Button color="inherit" onClick={aoConfigurar} sx={{ minHeight: 44 }}>
          Ver configuração
        </Button>
      }
    >
      <AlertTitle>{GOOGLE_PARADO}</AlertTitle>
      {problema}
    </Alert>
  );
}
