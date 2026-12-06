import { useState, type ReactNode } from 'react';
import { IconButton, ListItemIcon, Menu, MenuItem } from '@mui/material';
import MoreVertIcon from '@mui/icons-material/MoreVert';

export interface AcaoDoMenu {
  rotulo: string;
  icone: ReactNode;
  onClick: () => void;
  /** Ação que apaga algo: vai em vermelho. */
  perigo?: boolean;
}

/** Botão ⋮ que abre o menu de ações de um item (editar, pausar, excluir...); o menu fecha antes de a ação rodar. */
export function MenuDeAcoes({ rotulo, acoes }: Readonly<{ rotulo: string; acoes: AcaoDoMenu[] }>) {
  const [ancora, setAncora] = useState<HTMLElement | null>(null);
  const fechar = () => setAncora(null);
  return (
    <>
      <IconButton aria-label={rotulo} onClick={(e) => setAncora(e.currentTarget)} size="small">
        <MoreVertIcon />
      </IconButton>
      <Menu anchorEl={ancora} open={Boolean(ancora)} onClose={fechar}>
        {acoes.map((a) => (
          <MenuItem
            key={a.rotulo}
            onClick={() => {
              fechar();
              a.onClick();
            }}
            sx={a.perigo ? { color: 'error.main' } : undefined}
          >
            <ListItemIcon sx={a.perigo ? { color: 'inherit' } : undefined}>{a.icone}</ListItemIcon>
            {a.rotulo}
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}
