import type { ItemAgenda } from '../../types/agenda';
import type { Visao } from './calendario';
import { ParaTras } from './ParaTras';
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
  diasComOcultos: ReadonlySet<string>;
  paraTras: readonly ItemAgenda[];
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
  diasComOcultos,
  paraTras,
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
  return (
    <>
      <ParaTras itens={paraTras} hoje={hoje} aoAbrir={aoAbrir} />
      <VistaProgramacao
        dias={dias}
        hoje={hoje}
        minutosAgora={minutosAgora}
        porDia={porDia}
        diasComOcultos={diasComOcultos}
        aoAbrir={aoAbrir}
      />
    </>
  );
}
