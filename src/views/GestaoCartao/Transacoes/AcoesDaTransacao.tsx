import type { ReactElement } from 'react';
import { IconButton, ListItemIcon, Menu, MenuItem } from '@mui/material';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlineOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import EventBusyOutlinedIcon from '@mui/icons-material/EventBusyOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import { lerCancelamento, nomeSemMarcacao } from '../../../lib/financas/parcelas';
import { acoesDaParcela, type AcaoTransacao } from '../../../lib/financas/transacoes';
import type { Parcela } from '../../../types/financas';
import { AcoesDaLinha } from '../../../components/ui/AcoesDaLinha';
import { Dica } from '../../../components/ui/Dica';

interface Aparencia {
  icone: ReactElement;
  noMenu: string;
  dica: (p: Parcela) => string;
  rotuloDoBotao: (nome: string) => string;
  cor?: string;
}

const APARENCIA: Record<AcaoTransacao, Aparencia> = {
  parcelas: {
    icone: <ReceiptLongOutlinedIcon fontSize="small" />,
    noMenu: 'Ver parcelas',
    dica: () => 'Ver todas as parcelas',
    rotuloDoBotao: (nome) => `Ver parcelas de ${nome}`,
  },
  editar: {
    icone: <EditOutlinedIcon fontSize="small" />,
    noMenu: 'Editar',
    dica: () => 'Editar',
    rotuloDoBotao: (nome) => `Editar ${nome}`,
  },
  cancelar: {
    icone: <EventBusyOutlinedIcon fontSize="small" />,
    noMenu: 'Cancelar parcelas',
    dica: (p) => (lerCancelamento(p.nomeCompra) ? 'Ver cancelamento' : 'Cancelar parcelas restantes'),
    rotuloDoBotao: (nome) => `Cancelar parcelas de ${nome}`,
    cor: 'warning.main',
  },
  excluir: {
    icone: <DeleteOutlineIcon fontSize="small" />,
    noMenu: 'Excluir',
    dica: () => 'Excluir',
    rotuloDoBotao: (nome) => `Excluir ${nome}`,
    cor: 'error.main',
  },
};

interface AcoesProps {
  p: Parcela;
  onAcao: (acao: AcaoTransacao, parcela: Parcela) => void;
}

export function BotoesDaTransacao({ p, onAcao }: Readonly<AcoesProps>) {
  const nome = nomeSemMarcacao(p.nomeCompra);
  return (
    <AcoesDaLinha>
      {acoesDaParcela(p).map((acao) => {
        const aparencia = APARENCIA[acao];
        return (
          <Dica key={acao} title={aparencia.dica(p)}>
            <IconButton
              aria-label={aparencia.rotuloDoBotao(nome)}
              onClick={() => onAcao(acao, p)}
              sx={aparencia.cor ? { color: aparencia.cor } : undefined}
            >
              {aparencia.icone}
            </IconButton>
          </Dica>
        );
      })}
    </AcoesDaLinha>
  );
}

interface MenuProps {
  aberto: { anchor: HTMLElement; parcela: Parcela } | null;
  onFechar: () => void;
  onAcao: (acao: AcaoTransacao, parcela: Parcela) => void;
}

export function MenuDaTransacao({ aberto, onFechar, onAcao }: Readonly<MenuProps>) {
  const escolher = (acao: AcaoTransacao, parcela: Parcela) => {
    onAcao(acao, parcela);
    onFechar();
  };
  return (
    <Menu
      anchorEl={aberto?.anchor}
      open={Boolean(aberto)}
      onClose={onFechar}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      transformOrigin={{ vertical: 'top', horizontal: 'right' }}
    >
      {aberto &&
        acoesDaParcela(aberto.parcela).map((acao) => {
          const aparencia = APARENCIA[acao];
          const vermelho = acao === 'excluir';
          return (
            <MenuItem
              key={acao}
              onClick={() => escolher(acao, aberto.parcela)}
              sx={vermelho ? { color: 'error.main' } : undefined}
            >
              <ListItemIcon sx={vermelho ? { color: 'inherit' } : undefined}>{aparencia.icone}</ListItemIcon>
              {aparencia.noMenu}
            </MenuItem>
          );
        })}
    </Menu>
  );
}
