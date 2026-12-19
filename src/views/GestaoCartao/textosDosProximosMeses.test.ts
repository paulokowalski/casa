import { describe, expect, it } from 'vitest';
import { mesIdx, rotuloMesAno, rotuloMesLongo } from '../../lib/financas/parcelas';
import type { ProximosMeses } from '../../lib/financas/proximosMeses';
import { formatCurrency, formatPercent } from '../../utils/format';
import {
  escalaDasBarras,
  rodapeDaMedia,
  rodapeDasCompras,
  rodapeDoMaisPesado,
  subtituloDosProximos,
  valorDoMaisPesado,
} from './textosDosProximosMeses';

const DEZ_2026 = mesIdx({ ano: 2026, mes: 12 });
const NOV_2027 = mesIdx({ ano: 2027, mes: 11 });

const proximos = (campos: Partial<ProximosMeses> = {}): ProximosMeses => ({
  pontos: [
    { idx: DEZ_2026, rotulo: 'dez/26', total: 300, livre: 0 },
    { idx: NOV_2027, rotulo: 'nov/27', total: 100, livre: 0 },
  ],
  comprometido: 400,
  media: 200,
  qtdCompras: 2,
  maisPesado: { idx: DEZ_2026, total: 300 },
  livreDeParcelasIdx: null,
  continuaDepois: false,
  terminam: [],
  orcamento: null,
  ...campos,
});

const periodo = `${rotuloMesLongo(DEZ_2026).toLowerCase()} a ${rotuloMesLongo(NOV_2027).toLowerCase()}`;

describe('subtituloDosProximos', () => {
  it('mostra o período dos meses', () => {
    expect(subtituloDosProximos(proximos())).toBe(`Parcelas já assumidas de ${periodo}`);
  });

  it('com orçamento fala do que sobra para compras novas', () => {
    expect(subtituloDosProximos(proximos({ orcamento: 1000 }))).toBe(
      `Parcelas já assumidas de ${periodo} e quanto sobra do orçamento para compras novas`,
    );
  });

  it('sem dados ou sem meses fica o texto geral', () => {
    expect(subtituloDosProximos(null)).toBe('Parcelas já assumidas nos próximos meses');
    expect(subtituloDosProximos(proximos({ pontos: [] }))).toBe('Parcelas já assumidas nos próximos meses');
  });
});

describe('rodapés dos números', () => {
  it('compras no singular e no plural', () => {
    expect(rodapeDasCompras(1)).toBe('parcelas de 1 compra');
    expect(rodapeDasCompras(2)).toBe('parcelas de 2 compras');
  });

  it('a média mostra o percentual do orçamento quando há orçamento', () => {
    expect(rodapeDaMedia(proximos({ orcamento: 1000 }))).toBe(`${formatPercent(0.2)} do orçamento`);
    expect(rodapeDaMedia(proximos())).toBe('nos 12 meses');
  });

  it('o mês mais pesado mostra o mês e o total, ou nada sem parcelas', () => {
    expect(valorDoMaisPesado(proximos())).toBe(rotuloMesAno(DEZ_2026));
    expect(rodapeDoMaisPesado(proximos())).toBe(`${formatCurrency(300)} em parcelas`);
    expect(valorDoMaisPesado(proximos({ maisPesado: null }))).toBe('—');
    expect(rodapeDoMaisPesado(proximos({ maisPesado: null }))).toBe('');
  });
});

describe('escalaDasBarras', () => {
  it('é o maior entre o orçamento e o total de um mês', () => {
    expect(escalaDasBarras(proximos())).toBe(300);
    expect(escalaDasBarras(proximos({ orcamento: 1000 }))).toBe(1000);
  });

  it('sem meses e sem orçamento é zero', () => {
    expect(escalaDasBarras(proximos({ pontos: [] }))).toBe(0);
  });
});
