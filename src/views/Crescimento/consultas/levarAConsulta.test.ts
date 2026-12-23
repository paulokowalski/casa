import { describe, expect, it } from 'vitest';
import { marcosSemRegistro, medidasParaLevar, primeiros, vacinasParaLevar } from './levarAConsulta';
import type { Dose, Marcos, Medicao, SituacaoVacina, Vacinas } from '../../../types/crescimento';

const medida = (valor: number, percentil: number | null = null) => ({ valor, percentil, z: null, faixa: null });

const medicao = (data: string, campos: Partial<Medicao>): Medicao => ({
  id: data,
  data,
  idadeDias: 0,
  idade: '',
  peso: null,
  comprimento: null,
  perimetro: null,
  imc: null,
  observacao: null,
  criadoPor: null,
  ...campos,
});

describe('medidasParaLevar', () => {
  it('compara a última medida com a que valia na última consulta', () => {
    const medicoes = [
      medicao('2026-12-20', { peso: medida(7.1, 48) }),
      medicao('2026-11-02', { peso: medida(6.4), comprimento: medida(62) }),
      medicao('2026-12-01', { peso: medida(6.9), comprimento: medida(64.5, 60) }),
    ];
    expect(medidasParaLevar(medicoes, '2026-11-02')).toEqual([
      { rotulo: 'Peso', valor: '7,100 kg', percentil: 'P48', data: '2026-12-20', antes: '6,400 kg' },
      { rotulo: 'Altura', valor: '64,5 cm', percentil: 'P60', data: '2026-12-01', antes: '62 cm' },
    ]);
  });

  it('medida sem valor anterior aparece sozinha e a que não mudou desde a consulta fica fora', () => {
    const medicoes = [medicao('2026-11-02', { peso: medida(6.4) }), medicao('2026-12-01', { perimetro: medida(41) })];
    expect(medidasParaLevar(medicoes, '2026-11-02')).toEqual([
      { rotulo: 'Cabeça', valor: '41 cm', percentil: '', data: '2026-12-01', antes: null },
    ]);
  });

  it('sem consulta anterior leva a última de cada, sem comparar', () => {
    const medicoes = [medicao('2026-11-02', { peso: medida(6.4) }), medicao('2026-12-01', { peso: medida(7) })];
    expect(medidasParaLevar(medicoes, null)).toEqual([
      { rotulo: 'Peso', valor: '7,000 kg', percentil: '', data: '2026-12-01', antes: null },
    ]);
    expect(medidasParaLevar([], null)).toEqual([]);
  });
});

describe('vacinasParaLevar', () => {
  it('só as atrasadas e as de tomar agora', () => {
    const dose = (vacina: string, situacao: SituacaoVacina) => ({ vacina, dose: '1ª dose', situacao }) as Dose;
    const vacinas = {
      grupos: [
        { doses: [dose('A', 'ATRASADA'), dose('B', 'APLICADA')] },
        { doses: [dose('C', 'TOMAR_AGORA'), dose('D', 'PROXIMA'), dose('E', 'PRAZO_ENCERRADO')] },
      ],
    } as Vacinas;
    expect(vacinasParaLevar(vacinas)).toEqual(['A, 1ª dose (atrasada)', 'C, 1ª dose (tomar agora)']);
  });
});

describe('marcosSemRegistro', () => {
  it('só os de fases que já passaram', () => {
    const marcos = {
      faixas: [
        {
          marcos: [
            { texto: 'Sorri', situacao: 'ATINGIDO' },
            { texto: 'Senta', situacao: 'ATENCAO' },
          ],
        },
        { marcos: [{ texto: 'Anda', situacao: 'ESPERADO' }] },
      ],
    } as Marcos;
    expect(marcosSemRegistro(marcos)).toEqual(['Senta']);
  });
});

describe('primeiros', () => {
  it('mostra até 5 e conta o resto', () => {
    expect(primeiros(['1', '2', '3', '4', '5'])).toEqual({ mostrar: ['1', '2', '3', '4', '5'], resto: 0 });
    expect(primeiros(['1', '2', '3', '4', '5', '6', '7'])).toEqual({ mostrar: ['1', '2', '3', '4', '5'], resto: 2 });
  });
});
