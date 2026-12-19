import { describe, expect, it } from 'vitest';
import {
  indiceMaisPertoDoCentro,
  legendaDaPagina,
  marcadorDasPaginas,
  paginaSeguinteEmCiclo,
  paginasComFoto,
  rolagemParaCentralizar,
  tituloDaPagina,
} from './carrosselAlbum';
import type { Album, Foto, Lugar } from '../../types/crescimento';

const capa = { id: 'f1' } as Foto;

const lugar = (campos: Partial<Lugar> = {}): Lugar => ({
  chave: 'l1',
  tipo: 'ESPECIAL',
  titulo: 'Praia',
  numero: null,
  unidade: null,
  dataPrevista: null,
  situacao: 'FEITO' as Lugar['situacao'],
  dias: null,
  registroId: null,
  data: null,
  texto: null,
  capa,
  quantidadeFotos: 1,
  pesoKg: null,
  ...campos,
});

const album = (campos: Pick<Album, 'mesversarios' | 'primeirasVezes' | 'especiais'>) => campos as Album;

describe('paginasComFoto', () => {
  it('junta as três partes do álbum, só com capa, da mais recente para a mais antiga', () => {
    const paginas = paginasComFoto(
      album({
        mesversarios: [lugar({ chave: 'm1', data: '2026-01-10' }), lugar({ chave: 'sem-capa', capa: null })],
        primeirasVezes: [lugar({ chave: 'p1', data: '2026-03-01' })],
        especiais: [lugar({ chave: 'e1', data: null, dataPrevista: '2026-02-01' })],
      }),
    );
    expect(paginas.map((p) => p.chave)).toEqual(['p1', 'e1', 'm1']);
  });

  it('página sem data nenhuma vai para o fim', () => {
    const paginas = paginasComFoto(
      album({
        mesversarios: [lugar({ chave: 'sem-data' }), lugar({ chave: 'com-data', data: '2025-01-01' })],
        primeirasVezes: [],
        especiais: [],
      }),
    );
    expect(paginas.map((p) => p.chave)).toEqual(['com-data', 'sem-data']);
  });

  it('álbum sem fotos não tem páginas', () => {
    expect(paginasComFoto(album({ mesversarios: [], primeirasVezes: [], especiais: [] }))).toEqual([]);
  });
});

describe('tituloDaPagina', () => {
  it('mêsversário com número mostra o número e a unidade', () => {
    expect(tituloDaPagina(lugar({ tipo: 'MESVERSARIO', numero: '3', unidade: 'meses', titulo: 'Três meses' }))).toBe(
      '3 meses',
    );
  });

  it('mêsversário com número sem unidade', () => {
    expect(tituloDaPagina(lugar({ tipo: 'MESVERSARIO', numero: '1', unidade: null }))).toBe('1');
  });

  it('mêsversário sem número de verdade e as outras páginas usam o título', () => {
    expect(tituloDaPagina(lugar({ tipo: 'MESVERSARIO', numero: 'Nascimento', titulo: 'Nascimento' }))).toBe(
      'Nascimento',
    );
    expect(tituloDaPagina(lugar({ tipo: 'ESPECIAL', numero: '2', titulo: 'Praia' }))).toBe('Praia');
  });
});

describe('legendaDaPagina', () => {
  it('a data e o peso com até três casas', () => {
    expect(legendaDaPagina(lugar({ data: '2026-05-01', pesoKg: 6.4567 }))).toBe('1 mai 2026 · 6,457 kg');
  });

  it('sem data usa a prevista; sem peso fica só a data', () => {
    expect(legendaDaPagina(lugar({ dataPrevista: '2026-06-02' }))).toBe('2 jun 2026');
  });

  it('sem data nenhuma e sem peso fica vazia', () => {
    expect(legendaDaPagina(lugar())).toBe('');
  });
});

describe('indiceMaisPertoDoCentro', () => {
  const cartoes = [
    { inicio: 0, largura: 100 },
    { inicio: 110, largura: 100 },
    { inicio: 220, largura: 100 },
  ];

  it('acha o cartão com o meio mais perto do centro', () => {
    expect(indiceMaisPertoDoCentro(cartoes, 160)).toBe(1);
    expect(indiceMaisPertoDoCentro(cartoes, 300)).toBe(2);
    expect(indiceMaisPertoDoCentro(cartoes, -50)).toBe(0);
  });

  it('no empate fica o primeiro', () => {
    expect(indiceMaisPertoDoCentro(cartoes, 105)).toBe(0);
  });

  it('sem cartões fica no primeiro', () => {
    expect(indiceMaisPertoDoCentro([], 100)).toBe(0);
  });
});

describe('rolagemParaCentralizar', () => {
  it('rola até o cartão ficar no meio do trilho', () => {
    expect(rolagemParaCentralizar({ inicio: 20, largura: 300 }, { inicio: 520, largura: 200 })).toBe(450);
  });

  it('cartão no começo pede rolagem negativa, que o navegador trava em zero', () => {
    expect(rolagemParaCentralizar({ inicio: 0, largura: 300 }, { inicio: 0, largura: 200 })).toBe(-50);
  });
});

describe('paginaSeguinteEmCiclo', () => {
  it('anda uma página e da última volta para a primeira', () => {
    expect(paginaSeguinteEmCiclo(0, 3)).toBe(1);
    expect(paginaSeguinteEmCiclo(2, 3)).toBe(0);
  });
});

describe('marcadorDasPaginas', () => {
  it('uma página não tem marcador', () => {
    expect(marcadorDasPaginas(0)).toBe('nenhum');
    expect(marcadorDasPaginas(1)).toBe('nenhum');
  });

  it('até 12 páginas um ponto por página', () => {
    expect(marcadorDasPaginas(2)).toBe('pontos');
    expect(marcadorDasPaginas(12)).toBe('pontos');
  });

  it('mais de 12 páginas um contador', () => {
    expect(marcadorDasPaginas(13)).toBe('contador');
  });
});
