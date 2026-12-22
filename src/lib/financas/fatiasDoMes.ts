import type { VisaoMensal } from './tiposDaVisao';

export interface FatiaDoMes {
  id: 'contas' | 'cartao' | 'sobra';
  valor: number;
  percentual: number;
}

export function fatiasDoMes(visao: Pick<VisaoMensal, 'contasMes' | 'cartaoMes' | 'sobra'> | null): FatiaDoMes[] {
  if (!visao) return [];
  const partes = [
    { id: 'contas' as const, valor: visao.contasMes },
    { id: 'cartao' as const, valor: visao.cartaoMes },
    { id: 'sobra' as const, valor: visao.sobra ?? 0 },
  ].filter((p) => p.valor > 0);
  const soma = partes.reduce((total, p) => total + p.valor, 0);
  return partes.map((p) => ({ ...p, percentual: (p.valor / soma) * 100 }));
}
