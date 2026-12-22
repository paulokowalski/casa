import type { ReactNode } from 'react';
import { corDoIcone, type Tone } from '../../styles/tokens';
import { IconeDeApp } from './IconeDeApp';

interface IconBadgeProps {
  tone?: Tone;
  size?: number;
  children: ReactNode;
}

export function IconBadge({ tone = 'brand', size = 32, children }: Readonly<IconBadgeProps>) {
  return (
    <IconeDeApp cor={corDoIcone[tone]} tamanho={size}>
      {children}
    </IconeDeApp>
  );
}
