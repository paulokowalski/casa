import { describe, expect, it } from 'vitest';
import { parcela } from '../../test/fabricas';
import { formatCurrency } from '../../utils/format';
import type { ProximosMeses } from '../financas/proximosMeses';
import { mesIdx, rotuloMesAno } from '../financas/parcelas';
import { AMBAR, AMBAR_TEXTO, LILAS, LILAS_TEXTO, ROSA, VERDE_AGUA, VERDE_AGUA_TEXTO } from './coresDoPdf';
import {
  celulaDaParcela,
  compacto,
  corDaColunaParcela,
  indicadoresDoMes,
  linhaDaCompra,
  nomeDoArquivo,
  passoDoEixo,
  plural,
  resumoDosProximos,
  rotuloCartao,
  somaDasParcelas,
  subtitulo,
  textoLivreDeParcelas,
  valorDaParcela,
} from './conteudoDoPdfCartao';

const MARCO = mesIdx({ ano: 2027, mes: 3 });

function proximos(campos: Partial<ProximosMeses> = {}): ProximosMeses {
  return {
    pontos: [
      { idx: MARCO - 1, rotulo: 'fev', total: 300, livre: 0 },
      { idx: MARCO, rotulo: 'mar', total: 200, livre: 0 },
    ],
    comprometido: 500,
    media: 250,
    qtdCompras: 2,
    maisPesado: null,
    livreDeParcelasIdx: MARCO + 1,
    continuaDepois: false,
    terminam: [],
    orcamento: null,
    ...campos,
  };
}

const avista = parcela({ id: 'v', numeroParcela: 1, numeroTotalParcela: 1, valorParcela: 50, valorTotal: 50 });
const meio = parcela({ id: 'm', numeroParcela: 2, numeroTotalParcela: 10, valorParcela: 100, valorTotal: 1000 });
const ultima = parcela({ id: 'u', numeroParcela: 3, numeroTotalParcela: 3, valorParcela: 30, valorTotal: 90 });

describe('textos pequenos', () => {
  it('plural usa o singular só para um', () => {
    expect(plural(1, 'compra', 'compras')).toBe('1 compra');
    expect(plural(0, 'compra', 'compras')).toBe('0 compras');
    expect(plural(2, 'compra', 'compras')).toBe('2 compras');
  });

  it('cartão vazio ou TODOS aparece como Todos', () => {
    expect(rotuloCartao('')).toBe('Todos');
    expect(rotuloCartao('todos')).toBe('Todos');
    expect(rotuloCartao('Nubank')).toBe('Nubank');
  });

  it('valores do eixo ficam compactos a partir de mil', () => {
    expect(compacto(999.6)).toBe('1000');
    expect(compacto(250)).toBe('250');
    expect(compacto(1500)).toBe('1,5k');
    expect(compacto(-2000)).toBe('-2k');
  });

  it('valor da parcela inválido conta como zero', () => {
    expect(valorDaParcela(parcela({ valorParcela: Number.NaN }))).toBe(0);
    expect(somaDasParcelas([avista, meio, parcela({ valorParcela: Number.NaN })])).toBe(150);
    expect(somaDasParcelas([])).toBe(0);
  });
});

describe('passoDoEixo', () => {
  it('escolhe o menor passo redondo com até cinco linhas', () => {
    expect(passoDoEixo(400)).toBe(100);
    expect(passoDoEixo(1100)).toBe(250);
    expect(passoDoEixo(9000)).toBe(2000);
  });

  it('acima dos passos conhecidos divide em cinco', () => {
    expect(passoDoEixo(1_000_000)).toBe(200_000);
  });
});

describe('próximos meses', () => {
  it('diz a partir de quando o cartão fica livre', () => {
    expect(textoLivreDeParcelas(proximos())).toBe(`cartão livre de parcelas a partir de ${rotuloMesAno(MARCO + 1)}`);
  });

  it('sem parcelas futuras', () => {
    expect(textoLivreDeParcelas(proximos({ livreDeParcelasIdx: null }))).toBe('sem parcelas futuras');
  });

  it('quando as parcelas passam do gráfico, cita o último mês mostrado', () => {
    expect(textoLivreDeParcelas(proximos({ continuaDepois: true }))).toBe(
      `ainda há parcelas após ${rotuloMesAno(MARCO)}`,
    );
  });

  it('continua depois sem nenhum ponto não quebra', () => {
    expect(textoLivreDeParcelas(proximos({ continuaDepois: true, pontos: [] }))).toBe('ainda há parcelas futuras');
  });

  it('o resumo junta o comprometido, a média e o fim', () => {
    expect(resumoDosProximos(proximos())).toBe(
      `Parcelas já assumidas: ${formatCurrency(500)} em 12 meses   ·   média de ${formatCurrency(250)}/mês   ·   cartão livre de parcelas a partir de ${rotuloMesAno(MARCO + 1)}`,
    );
  });
});

describe('indicadoresDoMes', () => {
  it('mostra total, à vista, parcelado e o que termina, cada um com sua cor', () => {
    expect(indicadoresDoMes([avista, meio, ultima])).toEqual([
      { rotulo: 'Total gasto no mês', valor: formatCurrency(180), rodape: '3 lançamentos', cor: ROSA },
      { rotulo: 'À vista', valor: formatCurrency(50), rodape: '1 compra', cor: VERDE_AGUA },
      { rotulo: 'Parcelado', valor: formatCurrency(130), rodape: '2 parcelas', cor: LILAS },
      { rotulo: 'Terminam este mês', valor: formatCurrency(30), rodape: '1 parcelamento', cor: AMBAR },
    ]);
  });

  it('mês sem compras mostra zeros', () => {
    expect(indicadoresDoMes([]).map((i) => [i.valor, i.rodape])).toEqual([
      [formatCurrency(0), '0 lançamentos'],
      [formatCurrency(0), '0 compras'],
      [formatCurrency(0), '0 parcelas'],
      [formatCurrency(0), '0 parcelamentos'],
    ]);
  });
});

describe('tabela de compras', () => {
  it('parcela aparece como n/total e compra de uma vez como À vista', () => {
    expect(celulaDaParcela(meio)).toBe('2/10');
    expect(celulaDaParcela(avista)).toBe('À vista');
  });

  it('a linha tem data, nome, parcela, valor da parcela e total', () => {
    expect(linhaDaCompra(parcela({ dataCompra: '2027-01-15', nomeCompra: 'Geladeira' }))).toEqual([
      '15/01/2027',
      'Geladeira',
      '2/10',
      formatCurrency(100),
      formatCurrency(1000),
    ]);
  });

  it('total inválido aparece como zero', () => {
    expect(linhaDaCompra(parcela({ valorTotal: Number.NaN }))[4]).toBe(formatCurrency(0));
  });

  it('a coluna da parcela é âmbar na última, lilás no parcelado e verde à vista', () => {
    expect(corDaColunaParcela(ultima)).toEqual(AMBAR_TEXTO);
    expect(corDaColunaParcela(meio)).toEqual(LILAS_TEXTO);
    expect(corDaColunaParcela(avista)).toEqual(VERDE_AGUA_TEXTO);
  });
});

describe('cabeçalho e arquivo', () => {
  it('o nome do arquivo não tem acento, espaço nem maiúscula, e o mês tem dois dígitos', () => {
    expect(nomeDoArquivo('2027', '3', 'José da Conceição')).toBe('gastos-cartao-2027-03-jose-da-conceicao');
    expect(nomeDoArquivo('2027', '12', 'Ana')).toBe('gastos-cartao-2027-12-ana');
  });

  it('o subtítulo traz a pessoa, o cartão e quando foi gerado', () => {
    const agora = new Date(2027, 2, 8, 14, 5);
    expect(subtitulo('Ana', 'TODOS', agora)).toBe(
      `Pessoa: Ana   ·   Cartão: Todos   ·   Gerado em ${agora.toLocaleDateString('pt-BR')} às ${agora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`,
    );
  });
});
