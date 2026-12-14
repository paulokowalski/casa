import type { ReactNode } from 'react';
import SpaceDashboardOutlinedIcon from '@mui/icons-material/SpaceDashboardOutlined';
import CreditCardOutlinedIcon from '@mui/icons-material/CreditCardOutlined';
import CreditScoreOutlinedIcon from '@mui/icons-material/CreditScoreOutlined';
import InsightsOutlinedIcon from '@mui/icons-material/InsightsOutlined';
import WbSunnyOutlinedIcon from '@mui/icons-material/WbSunnyOutlined';
import AcUnitOutlinedIcon from '@mui/icons-material/AcUnitOutlined';
import DirectionsCarOutlinedIcon from '@mui/icons-material/DirectionsCarOutlined';
import PeopleAltOutlinedIcon from '@mui/icons-material/PeopleAltOutlined';
import MonitorHeartOutlinedIcon from '@mui/icons-material/MonitorHeartOutlined';
import ChildCareOutlinedIcon from '@mui/icons-material/ChildCareOutlined';
import EventNoteOutlinedIcon from '@mui/icons-material/EventNoteOutlined';
import FlightTakeoffOutlinedIcon from '@mui/icons-material/FlightTakeoffOutlined';
import LocalOfferOutlinedIcon from '@mui/icons-material/LocalOfferOutlined';
import AccountBalanceWalletOutlinedIcon from '@mui/icons-material/AccountBalanceWalletOutlined';
import HouseOutlinedIcon from '@mui/icons-material/HouseOutlined';
import FamilyRestroomOutlinedIcon from '@mui/icons-material/FamilyRestroomOutlined';
import AdminPanelSettingsOutlinedIcon from '@mui/icons-material/AdminPanelSettingsOutlined';
import { corDoAssunto } from '../../styles/tokens';

export interface NavItem {
  label: string;
  shortLabel: string;
  to: string;
  icon: ReactNode;
  adminOnly?: boolean;
}

/**
 * Um assunto do sistema. No celular, os assuntos que não são `recolhida` viram os botões da barra de baixo
 * (mais o "Mais"); no computador, os grupos do menu lateral.
 */
export interface NavSection {
  id: string;
  label: string;
  icon: ReactNode;
  /** Cor do assunto (ícones, título do grupo e item ativo). */
  cor: string;
  items: NavItem[];
  /** Grupo que fica fechado no menu lateral e só aparece no "Mais" do celular (ex.: Administração). */
  recolhida?: boolean;
}

export const INICIO: NavItem = {
  label: 'Início',
  shortLabel: 'Início',
  to: '/',
  icon: <SpaceDashboardOutlinedIcon />,
};

export const NAV_SECTIONS: NavSection[] = [
  {
    id: 'financas',
    cor: corDoAssunto.financas,
    label: 'Finanças',
    icon: <AccountBalanceWalletOutlinedIcon />,
    items: [
      { label: 'Gestão de Cartão', shortLabel: 'Cartão', to: '/gestao-cartao', icon: <CreditCardOutlinedIcon /> },
      { label: 'Gestão Financeira', shortLabel: 'Finanças', to: '/gestao-financeira', icon: <InsightsOutlinedIcon /> },
    ],
  },
  {
    id: 'casa',
    cor: corDoAssunto.casa,
    label: 'Casa',
    icon: <HouseOutlinedIcon />,
    items: [
      {
        label: 'Energia Solar',
        shortLabel: 'Energia',
        to: '/energia',
        icon: <WbSunnyOutlinedIcon />,
        adminOnly: true,
      },
      {
        label: 'Ar-condicionado',
        shortLabel: 'Ar',
        to: '/ar-condicionado',
        icon: <AcUnitOutlinedIcon />,
        adminOnly: true,
      },
      { label: 'Carros', shortLabel: 'Carros', to: '/carros', icon: <DirectionsCarOutlinedIcon />, adminOnly: true },
    ],
  },
  {
    id: 'familia',
    cor: corDoAssunto.familia,
    label: 'Família',
    icon: <FamilyRestroomOutlinedIcon />,
    items: [
      { label: 'Agenda', shortLabel: 'Agenda', to: '/agenda', icon: <EventNoteOutlinedIcon /> },
      { label: 'Crescimento', shortLabel: 'Crianças', to: '/crescimento', icon: <ChildCareOutlinedIcon /> },
      {
        label: 'Passagens',
        shortLabel: 'Passagens',
        to: '/passagens',
        icon: <FlightTakeoffOutlinedIcon />,
        adminOnly: true,
      },
      {
        label: 'Preços',
        shortLabel: 'Preços',
        to: '/precos',
        icon: <LocalOfferOutlinedIcon />,
        adminOnly: true,
      },
    ],
  },
  {
    id: 'admin',
    cor: corDoAssunto.admin,
    label: 'Administração',
    icon: <AdminPanelSettingsOutlinedIcon />,
    recolhida: true,
    items: [
      { label: 'Pessoas', shortLabel: 'Pessoas', to: '/pessoa', icon: <PeopleAltOutlinedIcon />, adminOnly: true },
      { label: 'Cartões', shortLabel: 'Cartões', to: '/cartoes', icon: <CreditScoreOutlinedIcon />, adminOnly: true },
      {
        label: 'Saúde do Servidor',
        shortLabel: 'Servidor',
        to: '/servidor',
        icon: <MonitorHeartOutlinedIcon />,
        adminOnly: true,
      },
    ],
  },
];

export const MAIS_ROTA = '/mais';

export const COR_INICIO = corDoAssunto.inicio;

export function navegacao(isAdmin: boolean): { sections: NavSection[]; items: NavItem[] } {
  const sections = NAV_SECTIONS.map((s) => ({ ...s, items: s.items.filter((i) => isAdmin || !i.adminOnly) })).filter(
    (s) => s.items.length > 0,
  );
  return { sections, items: [INICIO, ...sections.flatMap((s) => s.items)] };
}

export const isActive = (pathname: string, to: string) =>
  to === '/' ? pathname === '/' : pathname === to || pathname.startsWith(`${to}/`);

export function findNavItem(items: NavItem[], pathname: string): NavItem | undefined {
  return items.find((i) => isActive(pathname, i.to));
}

export function secaoDe(sections: NavSection[], pathname: string): NavSection | undefined {
  return sections.find((s) => s.items.some((i) => isActive(pathname, i.to)));
}
