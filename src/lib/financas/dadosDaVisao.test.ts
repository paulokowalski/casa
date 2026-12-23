import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fatura, lancamento } from '../../test/fabricas';
import { contasService, faturaService, rendaService } from '../../services/contas';
import { comprasService, despesasService } from '../../services/financas';
import { carregarPendenciasDaVisao } from '../../services/pendencias';
import { carregarDadosDaVisao } from './dadosDoMes';

const ana = { id: 1, nome: 'ANA' };
const beto = { id: 2, nome: 'BETO' };
const HOJE = new Date(2026, 2, 8, 12);

const renda = (valor: number) => ({
  competencia: '2026-03',
  valor,
  origem: null,
  herdada: false,
  doCadastro: true,
});

beforeEach(() => {
  vi.restoreAllMocks();
  vi.spyOn(contasService, 'lancamentos').mockImplementation(async (id) => [
    lancamento({ id: `l${id}`, contaId: `c${id}`, valor: id * 100, vencimento: `2026-03-0${id}` }),
  ]);
  vi.spyOn(contasService, 'listar').mockResolvedValue([]);
  vi.spyOn(rendaService, 'obter').mockImplementation(async (_ano, _mes, id) => renda(id * 1000));
  vi.spyOn(comprasService, 'parcelasDoMes').mockResolvedValue([]);
  vi.spyOn(despesasService, 'doAno').mockResolvedValue({});
  vi.spyOn(faturaService, 'listar').mockImplementation(async (id) => [
    fatura({ cartaoId: 'azul', cartao: 'AZUL', total: id === 1 ? 100 : -30, vencimento: '2026-03-04' }),
  ]);
});

describe('carregarDadosDaVisao', () => {
  it('uma pessoa: os dados dela, com a renda do cadastro e sem nomes nas linhas', async () => {
    const dados = await carregarDadosDaVisao([ana], 2026, 3);
    expect(dados).toMatchObject({ renda: 1000, rendaDoCadastro: true, porPessoa: [] });
    expect(dados.donos.size).toBe(0);
  });

  it('casa: soma todas as pessoas', async () => {
    const dados = await carregarDadosDaVisao([ana, beto], 2026, 3);
    expect(dados.renda).toBe(3000);
    expect(dados.lancamentos.map((l) => l.id)).toEqual(['l1', 'l2']);
    expect(dados.porPessoa.map((p) => [p.nome, p.gastos])).toEqual([
      ['ANA', 100],
      ['BETO', 200],
    ]);
  });

  it('casa: falha ao ler uma pessoa vira erro', async () => {
    vi.spyOn(contasService, 'listar').mockImplementation(async (id) => {
      if (id === 2) throw new Error('Não foi possível carregar as contas.');
      return [];
    });
    await expect(carregarDadosDaVisao([ana, beto], 2026, 3)).rejects.toThrow('Não foi possível carregar as contas.');
  });

  it('falha só na renda: erro na casa, mas a visão de uma pessoa continua abrindo', async () => {
    vi.spyOn(rendaService, 'obter').mockRejectedValue(new Error('fora do ar'));
    await expect(carregarDadosDaVisao([ana, beto], 2026, 3)).rejects.toThrow('a renda de ANA e BETO');
    await expect(carregarDadosDaVisao([ana], 2026, 3)).resolves.toMatchObject({ renda: null });
  });
});

describe('carregarPendenciasDaVisao', () => {
  it('uma pessoa: sem nome nos itens', async () => {
    const pendencias = await carregarPendenciasDaVisao([ana], HOJE);
    expect(pendencias.map((p) => [p.chave, p.valor, p.pessoas])).toEqual([
      ['conta-l1', 100, undefined],
      ['fatura-azul-2026-03', 100, undefined],
    ]);
  });

  it('casa: junta todos em ordem de vencimento, com os nomes e uma fatura por cartão', async () => {
    const pendencias = await carregarPendenciasDaVisao([ana, beto], HOJE);
    expect(pendencias.map((p) => [p.chave, p.valor, p.pessoas])).toEqual([
      ['conta-l1', 100, 'ANA'],
      ['conta-l2', 200, 'BETO'],
      ['fatura-azul-2026-03', 70, 'ANA e BETO'],
    ]);
  });
});
