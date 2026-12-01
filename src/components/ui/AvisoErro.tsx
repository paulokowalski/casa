import { Box, Button, Typography } from '@mui/material';
import { tones } from '../../styles/tokens';
import { Tijolo } from './Tijolo';

interface AvisoErroProps {
  mensagem: string;
  tentar?: () => void;
}

export function AvisoErro({ mensagem, tentar }: Readonly<AvisoErroProps>) {
  const t = tones.error;
  return (
    <Box
      role="alert"
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1.5,
        flexWrap: 'wrap',
        p: 1.5,
        pr: 2,
        borderRadius: 3,
        border: `1px solid ${t.border}`,
        bgcolor: t.bg,
        color: t.fg,
      }}
    >
      <Tijolo humor="preocupado" tamanho={44} decorativo />
      <Typography sx={{ flex: '1 1 200px', fontWeight: 500, color: 'inherit' }}>{mensagem}</Typography>
      {tentar && (
        <Button color="inherit" size="small" onClick={tentar}>
          Tentar de novo
        </Button>
      )}
    </Box>
  );
}
