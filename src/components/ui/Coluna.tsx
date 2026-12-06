import { Stack, type StackProps } from '@mui/material';

type ColunaProps = Omit<StackProps, 'spacing' | 'useFlexGap' | 'direction'>;

/** Corpo de uma tela: os blocos um embaixo do outro, com o espaço padrão entre eles (menor no celular). */
export function CorpoDaTela(props: Readonly<ColunaProps>) {
  return <Stack spacing={{ xs: 2, md: 3 }} useFlexGap {...props} />;
}

/** Seções dentro de uma aba ou painel: um pouco mais juntas que os blocos do corpo da tela. */
export function Secoes(props: Readonly<ColunaProps>) {
  return <Stack spacing={{ xs: 2, md: 2.5 }} useFlexGap {...props} />;
}
