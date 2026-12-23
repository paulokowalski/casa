import { cm, kg, percentil } from '../formato';
import type { Marcos, Medicao, SituacaoVacina, Vacinas } from '../../../types/crescimento';

type CampoDaMedida = 'peso' | 'comprimento' | 'perimetro';

const MEDIDAS: { campo: CampoDaMedida; rotulo: string; texto: (valor: number) => string }[] = [
  { campo: 'peso', rotulo: 'Peso', texto: kg },
  { campo: 'comprimento', rotulo: 'Altura', texto: cm },
  { campo: 'perimetro', rotulo: 'Cabeça', texto: cm },
];

const PENDENTES: Partial<Record<SituacaoVacina, string>> = { ATRASADA: 'atrasada', TOMAR_AGORA: 'tomar agora' };

const ITENS_NA_LISTA = 5;

export interface MedidaParaLevar {
  rotulo: string;
  valor: string;
  percentil: string;
  data: string;
  antes: string | null;
}

export function medidasParaLevar(medicoes: Medicao[], ultimaConsulta: string | null): MedidaParaLevar[] {
  const emOrdem = [...medicoes].sort((a, b) => a.data.localeCompare(b.data));
  return MEDIDAS.flatMap(({ campo, rotulo, texto }) => {
    const comValor = emOrdem.filter((m) => m[campo]);
    const ultima = comValor.at(-1);
    const medida = ultima?.[campo];
    if (!ultima || !medida || (ultimaConsulta && ultima.data <= ultimaConsulta)) return [];
    const anterior = ultimaConsulta && comValor.filter((m) => m.data <= ultimaConsulta).at(-1)?.[campo];
    return [
      {
        rotulo,
        valor: texto(medida.valor),
        percentil: percentil(medida.percentil),
        data: ultima.data,
        antes: anterior ? texto(anterior.valor) : null,
      },
    ];
  });
}

export const vacinasParaLevar = (vacinas: Vacinas): string[] =>
  vacinas.grupos
    .flatMap((g) => g.doses)
    .filter((d) => PENDENTES[d.situacao])
    .map((d) => `${d.vacina}, ${d.dose} (${PENDENTES[d.situacao]})`);

export const marcosSemRegistro = (marcos: Marcos): string[] =>
  marcos.faixas
    .flatMap((f) => f.marcos)
    .filter((m) => m.situacao === 'ATENCAO')
    .map((m) => m.texto);

export function primeiros(itens: string[]): { mostrar: string[]; resto: number } {
  const mostrar = itens.slice(0, ITENS_NA_LISTA);
  return { mostrar, resto: itens.length - mostrar.length };
}
