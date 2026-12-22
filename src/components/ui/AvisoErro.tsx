import { Button, Typography, Stack } from '@mui/material';
import { tones } from '../../styles/tokens';
import { Tijolo } from './Tijolo';

interface AvisoErroProps {
  mensagem: string;
  tentar?: () => void;
}

export function AvisoErro({ mensagem, tentar }: Readonly<AvisoErroProps>) {
  const t = tones.error;
  return (
    <Stack
      role="alert"
      direction="row"
      spacing={1.5}
      sx={{
        alignItems: 'center',
        flexWrap: 'wrap',
        p: 1.5,
        pr: 2,
        borderRadius: '22px',
        border: `1px solid ${t.border}`,
        bgcolor: t.bg,
        color: t.fg,
      }}
    >
      <Tijolo humor="preocupado" tamanho={44} decorativo />
      <Typography color="inherit" sx={{ flex: '1 1 200px', fontWeight: 500 }}>
        {mensagem}
      </Typography>
      {tentar && (
        <Button color="inherit" size="small" onClick={tentar}>
          Tentar de novo
        </Button>
      )}
    </Stack>
  );
}
