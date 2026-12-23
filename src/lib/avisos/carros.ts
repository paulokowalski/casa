import type { InsightDia } from '../../types/avisos';
import type { SituacaoDoCuidado, Veiculo } from '../../types/veiculos';
import { PRIORIDADE } from '../prioridadeDosAvisos';
import { prazoDoCuidado } from '../veiculos/cuidados';

const DESTAQUE: Partial<Record<SituacaoDoCuidado, Pick<InsightDia, 'tom' | 'prioridade'>>> = {
  VENCIDO: { tom: 'ruim', prioridade: PRIORIDADE.urgente },
  PROXIMO: { tom: 'info', prioridade: PRIORIDADE.acompanhamento },
};

const comoFrase = (texto: string) => `${texto.charAt(0).toUpperCase()}${texto.slice(1)}.`;

export function avisosCarros(veiculos: Veiculo[], agora = new Date()): InsightDia[] {
  return veiculos.flatMap((carro) =>
    carro.cuidados.flatMap((cuidado) => {
      const destaque = DESTAQUE[cuidado.situacao];
      if (!destaque) return [];
      return {
        id: `carro-${cuidado.id}`,
        ...destaque,
        link: '/carros',
        titulo: `${cuidado.titulo} · ${carro.apelido}`,
        texto: comoFrase(prazoDoCuidado(cuidado, carro.quilometragem?.km ?? null, agora)),
      };
    }),
  );
}
