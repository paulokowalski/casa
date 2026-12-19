import type { ReactNode } from 'react';
import { Avatar, Box } from '@mui/material';
import ChildCareRoundedIcon from '@mui/icons-material/ChildCareRounded';
import { acento, cor } from './estilo';
import type { Crianca, Foto } from '../../types/crescimento';

export function AvatarCrianca({ crianca, tamanho = 48 }: Readonly<{ crianca: Crianca; tamanho?: number }>) {
  const a = acento(crianca.sexo);
  return (
    <Avatar
      src={crianca.foto?.urls.mini}
      alt={crianca.nome}
      sx={{ width: tamanho, height: tamanho, bgcolor: a.claro, color: a.forte, border: `3px solid ${a.medio}` }}
    >
      <ChildCareRoundedIcon sx={{ fontSize: tamanho * 0.55 }} />
    </Avatar>
  );
}

/** Miniatura quadrada (recortada) de uma foto. */
export function Miniatura({
  foto,
  tamanho,
  raio = 2,
  onClick,
  rotulo,
}: Readonly<{ foto: Foto; tamanho?: number | string; raio?: number; onClick?: () => void; rotulo?: string }>) {
  return (
    <Box
      component={onClick ? 'button' : 'div'}
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      aria-label={rotulo ?? 'Ver foto'}
      sx={{
        p: 0,
        border: 0,
        cursor: onClick ? 'zoom-in' : 'default',
        width: tamanho ?? '100%',
        aspectRatio: '1 / 1',
        borderRadius: raio,
        overflow: 'hidden',
        bgcolor: cor.rosaClaro,
        display: 'block',
        '&:focus-visible': { outline: `3px solid ${cor.lilas}`, outlineOffset: 2 },
      }}
    >
      <Box
        component="img"
        src={foto.urls.mini}
        alt=""
        loading="lazy"
        sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
      />
    </Box>
  );
}

/** Cartão colorido com ícone e texto (atalhos e destaques). */
export function Bloco({
  fundo,
  children,
  onClick,
  sx,
}: Readonly<{ fundo: string; children: ReactNode; onClick?: () => void; sx?: object }>) {
  return (
    <Box
      component={onClick ? 'button' : 'div'}
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      sx={{
        bgcolor: fundo,
        borderRadius: 4,
        p: 2,
        border: 0,
        textAlign: 'left',
        font: 'inherit',
        color: cor.tinta,
        cursor: onClick ? 'pointer' : 'default',
        width: '100%',
        transition: 'transform .12s',
        '&:hover': onClick ? { transform: 'translateY(-1px)' } : undefined,
        '&:focus-visible': { outline: `3px solid ${cor.lilas}`, outlineOffset: 2 },
        ...sx,
      }}
    >
      {children}
    </Box>
  );
}
