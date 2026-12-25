import { describe, expect, it } from 'vitest';
import {
  avisoDeFalhas,
  avisoDoRobo,
  mensagemDaPausa,
  mensagemDoSalvo,
  pontosDoGrafico,
  precoDeAgora,
  rodapeDoAgora,
  rodapeDoMenor,
  semBuscas,
  subtituloDosPrecos,
  textoDoCashback,
} from './telaDePrecos';
import { brl } from './apoio';
import { formatDateTimeBR } from '../../utils/format';
import { ofertaDePreco as oferta, produtoMonitorado, resumoDePreco } from '../../test/fabricas';

const AS_15H = Date.parse('2026-12-10T15:00:00Z');

describe('subtituloDosPrecos', () => {
  it('diz quando foi a última busca e de quanto em quanto tempo o robô busca', () => {
    expect(subtituloDosPrecos({ geradoEm: '2026-12-10T12:00:00Z', intervaloHoras: 6 })).toBe(
      `Última busca ${formatDateTimeBR('2026-12-10T12:00:00Z')} · a cada 6 h no Buscapé, na KaBuM!, na Eneba e no Inter Shop`,
    );
  });

  it('sem intervalo conhecido mostra interrogação', () => {
    expect(subtituloDosPrecos({ geradoEm: '2026-12-10T12:00:00Z', intervaloHoras: null })).toContain('a cada ? h');
  });

  it('sem busca nenhuma explica o que é a tela', () => {
    expect(subtituloDosPrecos({ geradoEm: null, intervaloHoras: 6 })).toBe('Histórico de preços do robô de preços');
    expect(subtituloDosPrecos(null)).toBe('Histórico de preços do robô de preços');
  });
});

describe('avisoDoRobo', () => {
  it('avisa do robô parado depois de já ter gravado', () => {
    expect(avisoDoRobo({ desatualizado: true, geradoEm: '2026-12-10T12:00:00Z' })).toBe(
      'O robô de preços não grava há mais de duas rodadas. Confira o container robo-precos.',
    );
  });

  it('avisa do robô que nunca gravou', () => {
    expect(avisoDoRobo({ desatualizado: true, geradoEm: null })).toBe(
      'O robô de preços ainda não gravou nenhuma busca. Confira o container robo-precos.',
    );
  });

  it('com o robô em dia não avisa nada', () => {
    expect(avisoDoRobo({ desatualizado: false, geradoEm: null })).toBeNull();
    expect(avisoDoRobo(null)).toBeNull();
  });
});

const COM_CASHBACK = { precoCheio: 3950.48, percentual: 5, valor: 197.52 };

describe('textoDoCashback', () => {
  it('diz quanto se paga na hora e o percentual que volta', () => {
    expect(textoDoCashback(oferta({ cashback: COM_CASHBACK }))).toBe(`${brl(3950.48)} na hora, 5% de volta`);
  });

  it('percentual quebrado vai com vírgula', () => {
    expect(textoDoCashback(oferta({ cashback: { ...COM_CASHBACK, percentual: 2.5 } }))).toContain('2,5% de volta');
  });

  it('sem cashback não diz nada', () => {
    expect(textoDoCashback(oferta())).toBeNull();
  });
});

describe('rodapés do resumo', () => {
  it('o agora mostra loja, fonte e há quanto tempo foi visto', () => {
    expect(rodapeDoAgora(oferta(), AS_15H)).toBe('Loja A (Buscapé) · visto há 3 h');
  });

  it('o menor mostra loja e quando', () => {
    expect(rodapeDoMenor(oferta())).toBe(`Loja A em ${formatDateTimeBR('2026-12-10T12:00:00Z')}`);
  });

  it('os dois dizem o cashback', () => {
    const comCashback = oferta({ cashback: COM_CASHBACK });
    const texto = ` · ${brl(3950.48)} na hora, 5% de volta`;
    expect(rodapeDoAgora(comCashback, AS_15H)).toBe(`Loja A (Buscapé) · visto há 3 h${texto}`);
    expect(rodapeDoMenor(comCashback)).toBe(`Loja A em ${formatDateTimeBR('2026-12-10T12:00:00Z')}${texto}`);
  });

  it('loja desconhecida vira interrogação', () => {
    expect(rodapeDoAgora(oferta({ loja: null }), AS_15H)).toMatch(/^\? \(Buscapé\)/);
    expect(rodapeDoMenor(oferta({ loja: null }))).toMatch(/^\? em /);
  });
});

describe('precoDeAgora', () => {
  it('recente mostra o preço e há quanto tempo foi visto', () => {
    expect(precoDeAgora(resumoDePreco(), AS_15H)).toEqual({ valor: 900, rodape: 'Loja A (Buscapé) · visto há 3 h' });
  });

  it('antigo não mostra preço de agora, só o último e a data', () => {
    expect(precoDeAgora(resumoDePreco({ recente: false }), AS_15H)).toEqual({
      valor: null,
      rodape: `sem preço recente · último ${brl(900)} em ${formatDateTimeBR('2026-12-10T12:00:00Z')}`,
    });
  });
});

describe('avisoDeFalhas e semBuscas', () => {
  const DICA = 'Confira as palavras obrigatórias e o preço mínimo.';

  it('sem falhas não avisa; com falhas diz quantas, no singular e no plural', () => {
    expect(avisoDeFalhas(0)).toBeNull();
    expect(avisoDeFalhas(1)).toBe(`O robô procurou 1 vez e não achou. ${DICA}`);
    expect(avisoDeFalhas(5)).toBe(`O robô procurou 5 vezes seguidas e não achou. ${DICA}`);
  });

  it('produto sem nenhum preço diz se o robô já procurou', () => {
    expect(semBuscas(produtoMonitorado({ resumo: null }))).toBe(
      'Ainda sem buscas: o robô confere os produtos novos a cada minuto.',
    );
    expect(semBuscas(produtoMonitorado({ resumo: null, falhasSeguidas: 2 }))).toBe(avisoDeFalhas(2));
  });

  it('com preço guardado o cartão mostra os números', () => {
    expect(semBuscas(produtoMonitorado({ falhasSeguidas: 2 }))).toBeNull();
  });
});

describe('pontosDoGrafico', () => {
  it('converte a data em milissegundos e mantém preço e loja', () => {
    expect(pontosDoGrafico([{ em: '2026-12-10T12:00:00Z', preco: 900, loja: null }])).toEqual([
      { t: Date.parse('2026-12-10T12:00:00Z'), preco: 900, loja: null },
    ]);
  });

  it('sem pontos fica vazio', () => {
    expect(pontosDoGrafico([])).toEqual([]);
  });
});

describe('mensagens', () => {
  it('pausar e voltar a monitorar', () => {
    expect(mensagemDaPausa({ nome: 'Console', ativo: true })).toBe('"Console" pausado.');
    expect(mensagemDaPausa({ nome: 'Console', ativo: false })).toBe('"Console" voltou a ser monitorado.');
  });

  it('salvar um produto editado ou cadastrar um novo', () => {
    expect(mensagemDoSalvo({ nome: 'Console' })).toBe('"Console" salvo.');
    expect(mensagemDoSalvo(null)).toBe('Produto cadastrado. O robô já começa a buscar.');
  });
});
