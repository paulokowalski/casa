import { describe, expect, it } from 'vitest';
import { parcela } from '../../test/fabricas';
import { TODOS } from '../../services/financas';
import { idDaPessoaPeloNome, mesmaConsulta, orcamentoSemCadastro, separarPeriodo } from './consultaCartao';
import { mesIdx } from './parcelas';

const pessoas = [
  { id: 1, nome: 'Fulano Teste' },
  { id: 2, nome: 'Beltrana Teste' },
];
const usuario = { id: 7, nome: 'Ciclano Teste' };

describe('idDaPessoaPeloNome', () => {
  it('admin acha a pessoa no cadastro sem ligar para maiúsculas e espaços', () => {
    expect(idDaPessoaPeloNome('  beltrana TESTE ', { isAdmin: true, usuario, pessoas })).toBe(2);
  });

  it('admin com nome fora do cadastro fica sem id', () => {
    expect(idDaPessoaPeloNome('Outro Teste', { isAdmin: true, usuario, pessoas })).toBeNull();
  });

  it('quem não é admin só tem id quando o nome é o dele', () => {
    expect(idDaPessoaPeloNome('ciclano teste', { isAdmin: false, usuario, pessoas })).toBe(7);
    expect(idDaPessoaPeloNome('Fulano Teste', { isAdmin: false, usuario, pessoas })).toBeNull();
  });

  it('sem usuário logado quem não é admin fica sem id', () => {
    expect(idDaPessoaPeloNome('Ciclano Teste', { isAdmin: false, usuario: null, pessoas })).toBeNull();
  });

  it('Todos, vazio ou sem nome não é uma pessoa', () => {
    expect(idDaPessoaPeloNome(TODOS, { isAdmin: true, usuario, pessoas })).toBeNull();
    expect(idDaPessoaPeloNome('', { isAdmin: true, usuario, pessoas })).toBeNull();
    expect(idDaPessoaPeloNome(undefined, { isAdmin: true, usuario, pessoas })).toBeNull();
  });
});

describe('mesmaConsulta', () => {
  const consulta = { ano: '2026', mes: '3', pessoa: 'Fulano Teste', cartao: TODOS, ultimaParcela: TODOS };

  it('é a mesma quando todos os campos batem', () => {
    expect(mesmaConsulta(consulta, { ...consulta })).toBe(true);
  });

  it.each(['ano', 'mes', 'pessoa', 'cartao', 'ultimaParcela'] as const)('muda quando %s muda', (campo) => {
    expect(mesmaConsulta(consulta, { ...consulta, [campo]: 'outro' })).toBe(false);
  });

  it('sem consulta anterior não é a mesma', () => {
    expect(mesmaConsulta(null, consulta)).toBe(false);
  });
});

describe('orcamentoSemCadastro', () => {
  const base = { pessoa: 'Outro Teste', pessoaId: null, isAdmin: true, pessoasLidas: 2 };

  it('avisa quando a pessoa escolhida não está no cadastro já lido', () => {
    expect(orcamentoSemCadastro(base)).toBe(true);
  });

  it('não avisa enquanto o admin ainda não tem o cadastro', () => {
    expect(orcamentoSemCadastro({ ...base, pessoasLidas: 0 })).toBe(false);
  });

  it('quem não é admin é avisado mesmo sem cadastro lido', () => {
    expect(orcamentoSemCadastro({ ...base, isAdmin: false, pessoasLidas: 0 })).toBe(true);
  });

  it('não avisa com a pessoa achada, com Todos ou sem pessoa', () => {
    expect(orcamentoSemCadastro({ ...base, pessoaId: 1 })).toBe(false);
    expect(orcamentoSemCadastro({ ...base, pessoa: TODOS })).toBe(false);
    expect(orcamentoSemCadastro({ ...base, pessoa: undefined })).toBe(false);
  });
});

describe('separarPeriodo', () => {
  const MAR = mesIdx({ ano: 2026, mes: 3 });
  const periodo = [
    parcela({ id: 'dez', dataParcela: '2025-12-05' }),
    parcela({ id: 'fev', dataParcela: '2026-02-05' }),
    parcela({ id: 'mar', dataParcela: '2026-03-05' }),
    parcela({ id: 'abr', dataParcela: '2026-04-05' }),
    parcela({ id: 'mar27', dataParcela: '2027-03-05' }),
  ];
  const ids = (lista: { id: string }[]) => lista.map((p) => p.id);

  it('separa o mês, os 3 anteriores do mais perto ao mais longe e os 12 seguintes', () => {
    const { doMes, anteriores, proximos } = separarPeriodo(periodo, MAR);
    expect(ids(doMes)).toEqual(['mar']);
    expect(anteriores.map(ids)).toEqual([['fev'], [], ['dez']]);
    expect(proximos).toHaveLength(12);
    expect(proximos[0]).toEqual({ idx: MAR + 1, parcelas: [expect.objectContaining({ id: 'abr' })] });
    expect(proximos[11]).toEqual({ idx: MAR + 12, parcelas: [expect.objectContaining({ id: 'mar27' })] });
  });

  it('período vazio deixa todos os meses vazios', () => {
    const { doMes, anteriores, proximos } = separarPeriodo([], MAR);
    expect(doMes).toEqual([]);
    expect(anteriores).toEqual([[], [], []]);
    expect(proximos.every((m) => m.parcelas.length === 0)).toBe(true);
  });
});
