import { describe, expect, it } from 'vitest';
import { ofertaDePreco, produtoMonitorado, resumoDePreco } from '../../test/fabricas';
import type { CompraPreco } from '../../types/precos';
import { brl } from './apoio';
import {
  avisoDaEdicao,
  avisoDaNova,
  compraCompleta,
  dadosDaCompra,
  dadosDaOferta,
  errosDaCompra,
  fimDaVigia,
  paraCompraInput,
  textoDaVigia,
  vigiandoAte,
} from './compraDeProduto';

const HOJE = '2026-12-28';

const compra = (campos: Partial<CompraPreco> = {}): CompraPreco => ({
  id: 40,
  produtoId: 3,
  produto: 'Console',
  loja: 'Loja A',
  valorPago: 1234.5,
  mediaDaEpoca: 1300,
  compradoEm: '2026-12-20',
  vigiarAte: null,
  ...campos,
});

const form = (campos: object = {}) => ({ valor: '1.234,50', loja: 'Loja A', compradoEm: HOJE, ...campos });

describe('abertura do formulário', () => {
  it('traz o preço de agora, a loja e hoje', () => {
    expect(dadosDaOferta(produtoMonitorado(), ofertaDePreco({ preco: 899.9 }), HOJE)).toEqual({
      valor: '899,90',
      loja: 'Loja A',
      compradoEm: HOJE,
    });
  });

  it('com cashback o valor é o cheio, e sem loja vale a fonte', () => {
    const inter = ofertaDePreco({
      preco: 95,
      loja: null,
      fonte: 'Inter Shop',
      cashback: { precoCheio: 100, percentual: 5, valor: 5 },
    });
    expect(dadosDaOferta(produtoMonitorado(), inter, HOJE)).toMatchObject({ valor: '100,00', loja: 'Inter Shop' });
  });

  it('preço que não é mais o de agora não entra como valor pago nem a loja dele', () => {
    const velho = produtoMonitorado({ resumo: resumoDePreco({ recente: false }) });
    const vazio = { valor: '', loja: '', compradoEm: HOJE };
    expect(dadosDaOferta(velho, velho.resumo?.ultimo, HOJE)).toEqual(vazio);
    expect(dadosDaOferta(produtoMonitorado({ resumo: null }), undefined, HOJE)).toEqual(vazio);
  });

  it('editar e salvar sem mudar nada mantém a compra', () => {
    expect(paraCompraInput(dadosDaCompra(compra()))).toEqual({
      valorPago: 1234.5,
      loja: 'Loja A',
      compradoEm: '2026-12-20',
    });
    expect(paraCompraInput(dadosDaCompra(compra({ loja: null }))).loja).toBeNull();
  });
});

describe('conferência do formulário', () => {
  it('valor e data vazios travam o botão sem erro no campo', () => {
    expect(errosDaCompra(form({ valor: '', compradoEm: '' }), HOJE)).toEqual({});
    expect(compraCompleta(form({ valor: '' }))).toBe(false);
    expect(compraCompleta(form({ compradoEm: '' }))).toBe(false);
    expect(compraCompleta(form({ loja: '' }))).toBe(true);
  });

  it('valor zero é erro', () => {
    expect(errosDaCompra(form({ valor: '0,00' }), HOJE)).toHaveProperty('valor');
  });

  it('data vai de um ano atrás até hoje', () => {
    expect(errosDaCompra(form(), HOJE)).toEqual({});
    expect(errosDaCompra(form({ compradoEm: '2025-12-28' }), HOJE)).toEqual({});
    expect(errosDaCompra(form({ compradoEm: '2026-12-29' }), HOJE)).toEqual({
      compradoEm: 'Não pode ser depois de hoje',
    });
    expect(errosDaCompra(form({ compradoEm: '2025-12-27' }), HOJE)).toEqual({ compradoEm: 'Confira o ano' });
    expect(errosDaCompra(form({ compradoEm: '0202-12-20' }), HOJE)).toEqual({ compradoEm: 'Confira o ano' });
  });

  it('compra salva há mais de um ano só confere o ano se a data mudar', () => {
    const antiga = form({ compradoEm: '2025-10-01' });
    expect(errosDaCompra(antiga, HOJE, '2025-10-01')).toEqual({});
    expect(errosDaCompra({ ...antiga, valor: '0' }, HOJE, '2025-10-01')).toEqual({ valor: expect.any(String) });
    expect(errosDaCompra(antiga, HOJE, '2025-10-02')).toEqual({ compradoEm: 'Confira o ano' });
    expect(errosDaCompra(antiga, HOJE)).toEqual({ compradoEm: 'Confira o ano' });
  });

  it('loja só com espaços vai como nula', () => {
    expect(paraCompraInput(form({ loja: '   ' })).loja).toBeNull();
    expect(paraCompraInput(form({ loja: ' Loja B ' })).loja).toBe('Loja B');
  });
});

describe('vigia', () => {
  it('vale 7 dias depois da compra, passando o ano, e o último dia conta', () => {
    expect(fimDaVigia(HOJE, HOJE)).toBe('2027-01-04');
    expect(fimDaVigia('2026-12-21', HOJE)).toBe(HOJE);
    expect(fimDaVigia('2026-12-20', HOJE)).toBeNull();
    expect(fimDaVigia('', HOJE)).toBeNull();
  });

  it('na lista só aparece até o último dia', () => {
    expect(vigiandoAte({ vigiarAte: HOJE }, HOJE)).toBe('Vigiando até 28/12');
    expect(vigiandoAte({ vigiarAte: '2026-12-27' }, HOJE)).toBeNull();
    expect(vigiandoAte({ vigiarAte: null }, HOJE)).toBeNull();
  });

  it('no cartão diz o que foi pago, o prazo e se já apareceu mais barato', () => {
    const vigia = { valorPago: 950, ate: '2027-01-04' };
    expect(textoDaVigia(produtoMonitorado())).toBeNull();
    expect(textoDaVigia(produtoMonitorado({ vigia }))).toBe(
      `Comprado por ${brl(950)}, vigiando até 04/01. Agora está ${brl(50)} mais barato: ${brl(900)} em Loja A.`,
    );
    expect(textoDaVigia(produtoMonitorado({ vigia: { ...vigia, valorPago: 900 } }))).toBe(
      `Comprado por ${brl(900)}, vigiando até 04/01.`,
    );
  });
});

describe('aviso depois de gravar', () => {
  it('diz o que aconteceu com o produto', () => {
    expect(avisoDaNova(compra())).toBe('Compra registrada. "Console" foi pausado.');
    expect(avisoDaNova(compra({ vigiarAte: '2027-01-04' }))).toBe(
      'Compra registrada. "Console" continua sendo buscado até 04/01.',
    );
  });

  it('na edição avisa quando a mudança acabou com a vigia', () => {
    const vigiada = compra({ vigiarAte: '2027-01-04' });
    expect(avisoDaEdicao(compra(), compra(), HOJE)).toBe('Compra atualizada.');
    expect(avisoDaEdicao(vigiada, vigiada, HOJE)).toBe('Compra atualizada.');
    expect(avisoDaEdicao(vigiada, compra(), HOJE)).toBe(
      'Compra atualizada. O prazo da vigia já passou e "Console" foi pausado.',
    );
    expect(avisoDaEdicao(compra({ vigiarAte: '2026-12-27' }), compra(), HOJE)).toBe('Compra atualizada.');
  });
});
