import { describe, expect, it } from 'vitest';
import { mesIdx } from '../../lib/financas/parcelas';
import type { ProximosMeses } from '../../lib/financas/proximosMeses';
import { formatCurrency } from '../../utils/format';
import {
  filtroDeUltimaParcela,
  livreDeParcelas,
  nomeDoMesAnterior,
  rodapeDasQuitadas,
  textoDoOrcamento,
  tomDoOrcamento,
} from './indicadores';

const JAN_2027 = mesIdx({ ano: 2027, mes: 1 });
const DEZ_2026 = mesIdx({ ano: 2026, mes: 12 });

const orcamento = (usadoPct: number, restante = 0, diasRestantes: number | null = null) => ({
  valor: 3000,
  usadoPct,
  restante,
  diasRestantes,
});

const proximos = (campos: Partial<ProximosMeses> = {}): ProximosMeses => ({
  pontos: [
    { idx: DEZ_2026, rotulo: 'dez/26', total: 300, livre: 0 },
    { idx: JAN_2027, rotulo: 'jan/27', total: 0, livre: 0 },
  ],
  comprometido: 300,
  media: 150,
  qtdCompras: 1,
  maisPesado: { idx: DEZ_2026, total: 300 },
  livreDeParcelasIdx: JAN_2027,
  continuaDepois: false,
  terminam: [],
  orcamento: null,
  ...campos,
});

describe('tomDoOrcamento', () => {
  it('sem orçamento fica neutro', () => {
    expect(tomDoOrcamento(null)).toBe('neutral');
  });

  it('até 90% é folgado, acima de 90% é atenção e acima de 100% estourou', () => {
    expect(tomDoOrcamento(orcamento(0))).toBe('success');
    expect(tomDoOrcamento(orcamento(0.9))).toBe('success');
    expect(tomDoOrcamento(orcamento(0.901))).toBe('warning');
    expect(tomDoOrcamento(orcamento(1))).toBe('warning');
    expect(tomDoOrcamento(orcamento(1.001))).toBe('error');
  });
});

describe('textoDoOrcamento', () => {
  it('mostra quanto resta e os dias que faltam no mês', () => {
    expect(textoDoOrcamento(orcamento(0.5, 1500, 12))).toBe(`Restam ${formatCurrency(1500, true)} · 12 dias`);
  });

  it('orçamento exato ainda é "Restam" zero', () => {
    expect(textoDoOrcamento(orcamento(1, 0, null))).toBe(`Restam ${formatCurrency(0, true)}`);
  });

  it('estourado mostra o excesso sem sinal', () => {
    expect(textoDoOrcamento(orcamento(1.2, -600.4, 3))).toBe(`Excedeu ${formatCurrency(600.4, true)} · 3 dias`);
  });

  it('mês que não é o atual não mostra os dias', () => {
    expect(textoDoOrcamento(orcamento(0.5, 1500, null))).toBe(`Restam ${formatCurrency(1500, true)}`);
  });

  it('zero dias restantes (último dia do mês) ainda aparece', () => {
    expect(textoDoOrcamento(orcamento(0.5, 1500, 0))).toBe(`Restam ${formatCurrency(1500, true)} · 0 dias`);
  });
});

describe('nomeDoMesAnterior', () => {
  it('é o mês anterior ao de referência', () => {
    expect(nomeDoMesAnterior(mesIdx({ ano: 2026, mes: 3 }))).toBe('fevereiro');
  });

  it('em janeiro volta para dezembro', () => {
    expect(nomeDoMesAnterior(JAN_2027)).toBe('dezembro');
  });
});

describe('rodapeDasQuitadas', () => {
  it('sem compras quitadas no mês', () => {
    expect(rodapeDasQuitadas({ refIdx: DEZ_2026, terminamEsteMes: { qtd: 0, libera: 0 } })).toBe(
      'Nenhuma parcela termina este mês',
    );
  });

  it('uma compra quitada, com o alívio a partir do mês seguinte (virada do ano)', () => {
    expect(rodapeDasQuitadas({ refIdx: DEZ_2026, terminamEsteMes: { qtd: 1, libera: 200 } })).toBe(
      '1 compra quitada · alívio a partir de janeiro',
    );
  });

  it('várias compras quitadas no plural', () => {
    expect(rodapeDasQuitadas({ refIdx: mesIdx({ ano: 2026, mes: 3 }), terminamEsteMes: { qtd: 3, libera: 450 } })).toBe(
      '3 compras quitadas · alívio a partir de abril',
    );
  });
});

describe('livreDeParcelas', () => {
  it('ainda carregando ou sem parcelas futuras mostra traço', () => {
    const vazio = { valor: '—', rodape: 'sem parcelas futuras' };
    expect(livreDeParcelas(null)).toEqual(vazio);
    expect(livreDeParcelas(proximos({ livreDeParcelasIdx: null }))).toEqual(vazio);
  });

  it('mostra o mês em que o cartão fica livre, mesmo depois da virada do ano', () => {
    expect(livreDeParcelas(proximos())).toEqual({ valor: 'jan/27', rodape: 'se não houver compras novas' });
  });

  it('com parcelas até o fim da janela, avisa que continua depois do último mês', () => {
    expect(livreDeParcelas(proximos({ livreDeParcelasIdx: JAN_2027 + 1, continuaDepois: true }))).toEqual({
      valor: 'Após jan/27',
      rodape: 'ainda há parcelas depois',
    });
  });
});

describe('filtroDeUltimaParcela', () => {
  it('lista completa não leva filtro ao PDF', () => {
    expect(filtroDeUltimaParcela(false, 'SIM')).toBeNull();
  });

  it('só as que terminam ou sem as que terminam', () => {
    expect(filtroDeUltimaParcela(true, 'SIM')).toBe('somente a última parcela');
    expect(filtroDeUltimaParcela(true, 'NAO')).toBe('sem as últimas parcelas');
  });
});
