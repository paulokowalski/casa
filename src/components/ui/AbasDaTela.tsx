import { Tab, Tabs } from '@mui/material';

interface AbasDaTelaProps<T extends string> {
  abas: readonly { id: T; rotulo: string }[];
  valor: T;
  onMudar: (aba: T) => void;
  rotulo: string;
}

/** Linha de abas logo abaixo dos números principais de uma tela (lista do dia a dia / análises). */
export function AbasDaTela<T extends string>({ abas, valor, onMudar, rotulo }: Readonly<AbasDaTelaProps<T>>) {
  return (
    <Tabs
      value={valor}
      onChange={(_e, v: T) => onMudar(v)}
      aria-label={rotulo}
      variant="scrollable"
      scrollButtons="auto"
      allowScrollButtonsMobile
      sx={{ borderBottom: 1, borderColor: 'divider' }}
    >
      {abas.map((a) => (
        <Tab key={a.id} value={a.id} label={a.rotulo} />
      ))}
    </Tabs>
  );
}
