import type { ItemAgenda } from '../../types/agenda';
import type { Visao } from './calendario';
import { VistaMes } from './VistaMes';
import { VistaSemana } from './VistaSemana';
import { VistaProgramacao } from './VistaProgramacao';

interface VistasDaAgendaProps {
  visao: Visao;
  dias: string[];
  ano: number;
  mes: number;
  hoje: string;
  minutosAgora: number;
  porDia: ReadonlyMap<string, ItemAgenda[]>;
  aoAbrir: (item: ItemAgenda) => void;
  aoVerDia: (dia: string) => void;
}

export function VistasDaAgenda({
  visao,
  dias,
  ano,
  mes,
  hoje,
  minutosAgora,
  porDia,
  aoAbrir,
  aoVerDia,
}: Readonly<VistasDaAgendaProps>) {
  if (visao === 'mes')
    return (
      <VistaMes dias={dias} mes={mes} ano={ano} hoje={hoje} porDia={porDia} aoAbrir={aoAbrir} aoVerDia={aoVerDia} />
    );
  if (visao === 'semana')
    return (
      <VistaSemana
        dias={dias}
        hoje={hoje}
        minutosAgora={minutosAgora}
        porDia={porDia}
        aoAbrir={aoAbrir}
        aoVerDia={aoVerDia}
      />
    );
  return <VistaProgramacao dias={dias} hoje={hoje} minutosAgora={minutosAgora} porDia={porDia} aoAbrir={aoAbrir} />;
}
