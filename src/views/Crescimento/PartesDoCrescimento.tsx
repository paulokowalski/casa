import { useState } from 'react';
import { Chip, IconButton, ListItemIcon, Menu, MenuItem, Stack } from '@mui/material';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import MoreVertRoundedIcon from '@mui/icons-material/MoreVertRounded';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import GroupOutlinedIcon from '@mui/icons-material/GroupOutlined';
import type { ReactNode } from 'react';
import { AvatarCrianca } from './componentes';
import { primeiroNome } from './formato';
import type { Crianca } from '../../types/crescimento';

interface MenuDaCriancaProps {
  crianca: Crianca | null;
  responsavel: boolean;
  temFamilia: boolean;
  aoEditar: (crianca: Crianca) => void;
  aoCadastrar: () => void;
  aoAbrirFamilia: () => void;
}

function ItemDoMenu({
  icone,
  aoEscolher,
  children,
}: Readonly<{ icone: ReactNode; aoEscolher: () => void; children: ReactNode }>) {
  return (
    <MenuItem onClick={aoEscolher}>
      <ListItemIcon>{icone}</ListItemIcon>
      {children}
    </MenuItem>
  );
}

export function MenuDaCrianca({
  crianca,
  responsavel,
  temFamilia,
  aoEditar,
  aoCadastrar,
  aoAbrirFamilia,
}: Readonly<MenuDaCriancaProps>) {
  const [ancora, setAncora] = useState<HTMLElement | null>(null);
  const fecharE = (acao: () => void) => () => {
    setAncora(null);
    acao();
  };
  return (
    <>
      <IconButton aria-label="Mais opções" onClick={(e) => setAncora(e.currentTarget)}>
        <MoreVertRoundedIcon />
      </IconButton>
      <Menu anchorEl={ancora} open={Boolean(ancora)} onClose={() => setAncora(null)}>
        {crianca?.podeEditar && (
          <ItemDoMenu icone={<EditOutlinedIcon fontSize="small" />} aoEscolher={fecharE(() => aoEditar(crianca))}>
            Dados de {primeiroNome(crianca.nome)}
          </ItemDoMenu>
        )}
        {responsavel && (
          <ItemDoMenu icone={<AddRoundedIcon fontSize="small" />} aoEscolher={fecharE(aoCadastrar)}>
            Nova criança
          </ItemDoMenu>
        )}
        {temFamilia && (
          <ItemDoMenu icone={<GroupOutlinedIcon fontSize="small" />} aoEscolher={fecharE(aoAbrirFamilia)}>
            Família e permissões
          </ItemDoMenu>
        )}
      </Menu>
    </>
  );
}

interface EscolhaDaCriancaProps {
  criancas: Crianca[];
  escolhidaId: string | undefined;
  aoEscolher: (id: string) => void;
}

export function EscolhaDaCrianca({ criancas, escolhidaId, aoEscolher }: Readonly<EscolhaDaCriancaProps>) {
  if (criancas.length <= 1) return null;
  return (
    <Stack direction="row" spacing={1} sx={{ mb: 1.5, overflowX: 'auto', pb: 0.5 }}>
      {criancas.map((c) => (
        <Chip
          key={c.id}
          label={primeiroNome(c.nome)}
          avatar={<AvatarCrianca crianca={c} tamanho={24} />}
          color={c.id === escolhidaId ? 'primary' : 'default'}
          variant={c.id === escolhidaId ? 'filled' : 'outlined'}
          onClick={() => aoEscolher(c.id)}
        />
      ))}
    </Stack>
  );
}
