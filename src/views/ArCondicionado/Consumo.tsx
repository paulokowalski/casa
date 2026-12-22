import { useState } from 'react';
import { Secao } from '../Servidor/Secao';
import { ConsumoDoPeriodo } from './ConsumoDoPeriodo';
import { Escolha } from './Escolha';
import { FiltroDePeriodo } from './FiltroDePeriodo';
import type { Periodo } from './filtroDePeriodo';
import { aparelhoDaEscolha } from './rotulos';

interface ConsumoProps {
  periodo: Periodo;
  erroDoPeriodo: string | null;
  hoje: string;
  aoMudarPeriodo: (periodo: Periodo) => void;
  nomes: [string, string][];
  tarifa: number;
}

export function Consumo({ periodo, erroDoPeriodo, hoje, aoMudarPeriodo, nomes, tarifa }: Readonly<ConsumoProps>) {
  const [escolhido, setAparelho] = useState('todos');
  const aparelho = aparelhoDaEscolha(nomes, escolhido);
  return (
    <Secao id="ar-consumo" titulo="Consumo">
      <FiltroDePeriodo periodo={periodo} hoje={hoje} erro={erroDoPeriodo} aoMudar={aoMudarPeriodo} />
      <Escolha rotulo="Aparelho" valor={aparelho} opcoes={[['todos', 'Todos'], ...nomes]} aoMudar={setAparelho} />
      {!erroDoPeriodo && (
        <ConsumoDoPeriodo periodo={periodo} hoje={hoje} aparelho={aparelho} nomes={nomes} tarifa={tarifa} />
      )}
    </Secao>
  );
}
