import { Button } from '@mui/material';
import { ATALHO_DA_ACAO, dicaDaAcao, type AcaoPrincipal } from './acaoPrincipal';
import { Dica } from './Dica';

export function BotaoPrincipal({ label, icon, onClick }: Readonly<AcaoPrincipal>) {
  return (
    <Dica title={dicaDaAcao(label)} describeChild>
      <Button
        variant="contained"
        startIcon={icon}
        aria-keyshortcuts={ATALHO_DA_ACAO}
        onClick={onClick}
        sx={{ display: { xs: 'none', sm: 'inline-flex' } }}
      >
        {label}
      </Button>
    </Dica>
  );
}
