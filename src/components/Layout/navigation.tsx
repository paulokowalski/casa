import type { ReactNode } from 'react';
import SpaceDashboardRoundedIcon from '@mui/icons-material/SpaceDashboardRounded';
import CreditCardRoundedIcon from '@mui/icons-material/CreditCardRounded';
import CreditScoreRoundedIcon from '@mui/icons-material/CreditScoreRounded';
import InsightsRoundedIcon from '@mui/icons-material/InsightsRounded';
import WbSunnyRoundedIcon from '@mui/icons-material/WbSunnyRounded';
import AcUnitRoundedIcon from '@mui/icons-material/AcUnitRounded';
import DirectionsCarRoundedIcon from '@mui/icons-material/DirectionsCarRounded';
import PeopleAltRoundedIcon from '@mui/icons-material/PeopleAltRounded';
import MonitorHeartRoundedIcon from '@mui/icons-material/MonitorHeartRounded';
import ChildCareRoundedIcon from '@mui/icons-material/ChildCareRounded';
import EventNoteRoundedIcon from '@mui/icons-material/EventNoteRounded';
import FlightTakeoffRoundedIcon from '@mui/icons-material/FlightTakeoffRounded';
import LocalOfferRoundedIcon from '@mui/icons-material/LocalOfferRounded';
import AccountBalanceWalletRoundedIcon from '@mui/icons-material/AccountBalanceWalletRounded';
import HouseRoundedIcon from '@mui/icons-material/HouseRounded';
import FamilyRestroomRoundedIcon from '@mui/icons-material/FamilyRestroomRounded';
import AdminPanelSettingsRoundedIcon from '@mui/icons-material/AdminPanelSettingsRounded';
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
  icon: <SpaceDashboardRoundedIcon />,
};

export const NAV_SECTIONS: NavSection[] = [
  {
    id: 'financas',
    cor: corDoAssunto.financas,
    label: 'Finanças',
    icon: <AccountBalanceWalletRoundedIcon />,
    items: [
      { label: 'Gestão de Cartão', shortLabel: 'Cartão', to: '/gestao-cartao', icon: <CreditCardRoundedIcon /> },
      { label: 'Gestão Financeira', shortLabel: 'Finanças', to: '/gestao-financeira', icon: <InsightsRoundedIcon /> },
    ],
  },
  {
    id: 'casa',
    cor: corDoAssunto.casa,
    label: 'Casa',
    icon: <HouseRoundedIcon />,
    items: [
      {
        label: 'Energia Solar',
        shortLabel: 'Energia',
        to: '/energia',
        icon: <WbSunnyRoundedIcon />,
        adminOnly: true,
      },
      {
        label: 'Ar-condicionado',
        shortLabel: 'Ar',
        to: '/ar-condicionado',
        icon: <AcUnitRoundedIcon />,
        adminOnly: true,
      },
      { label: 'Carros', shortLabel: 'Carros', to: '/carros', icon: <DirectionsCarRoundedIcon />, adminOnly: true },
    ],
  },
  {
    id: 'familia',
    cor: corDoAssunto.familia,
    label: 'Família',
    icon: <FamilyRestroomRoundedIcon />,
    items: [
      { label: 'Agenda', shortLabel: 'Agenda', to: '/agenda', icon: <EventNoteRoundedIcon /> },
      { label: 'Crescimento', shortLabel: 'Crianças', to: '/crescimento', icon: <ChildCareRoundedIcon /> },
      {
        label: 'Passagens',
        shortLabel: 'Passagens',
        to: '/passagens',
        icon: <FlightTakeoffRoundedIcon />,
        adminOnly: true,
      },
      {
        label: 'Preços',
        shortLabel: 'Preços',
        to: '/precos',
        icon: <LocalOfferRoundedIcon />,
        adminOnly: true,
      },
    ],
  },
  {
    id: 'admin',
    cor: corDoAssunto.admin,
    label: 'Administração',
    icon: <AdminPanelSettingsRoundedIcon />,
    recolhida: true,
    items: [
      { label: 'Pessoas', shortLabel: 'Pessoas', to: '/pessoa', icon: <PeopleAltRoundedIcon />, adminOnly: true },
      { label: 'Cartões', shortLabel: 'Cartões', to: '/cartoes', icon: <CreditScoreRoundedIcon />, adminOnly: true },
      {
        label: 'Saúde do Servidor',
        shortLabel: 'Servidor',
        to: '/servidor',
        icon: <MonitorHeartRoundedIcon />,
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

export const telaDoAssunto = (secao: NavSection, ultima: string | undefined): string =>
  ultima && secao.items.some((i) => isActive(ultima, i.to)) ? ultima : secao.items[0].to;

export function secaoDe(sections: NavSection[], pathname: string): NavSection | undefined {
  return sections.find((s) => s.items.some((i) => isActive(pathname, i.to)));
}
