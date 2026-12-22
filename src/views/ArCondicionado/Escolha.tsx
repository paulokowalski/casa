import { Box, ToggleButton, ToggleButtonGroup } from '@mui/material';

interface EscolhaProps<T extends string> {
  rotulo: string;
  valor: T | null;
  opcoes: [T, string][];
  aoMudar: (valor: T) => void;
}

export function Escolha<T extends string>({ rotulo, valor, opcoes, aoMudar }: Readonly<EscolhaProps<T>>) {
  return (
    <Box sx={{ maxWidth: '100%', overflowX: 'auto' }}>
      <ToggleButtonGroup
        exclusive
        size="small"
        value={valor}
        onChange={(_e, v: T | null) => v && aoMudar(v)}
        aria-label={rotulo}
      >
        {opcoes.map(([id, texto]) => (
          <ToggleButton key={id} value={id} sx={{ px: 1.5, textTransform: 'none', whiteSpace: 'nowrap' }}>
            {texto}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>
    </Box>
  );
}
