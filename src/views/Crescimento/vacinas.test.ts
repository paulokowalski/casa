import { describe, expect, it } from 'vitest';
import {
  acaoDaDose,
  edicaoJaRegistrada,
  formDaEdicao,
  legendaDaDose,
  mostraSituacao,
  tituloDaEdicao,
  ultimoLocalUsado,
  type Edicao,
} from './vacinas';
import type { Dose, GrupoVacinas, VacinaExtra } from '../../types/crescimento';

const dose = (campos: Partial<Dose> = {}): Dose => ({
  id: 'd1',
  vacina: 'BCG',
  dose: 'Dose única',
  idadeMeses: 0,
  dataPrevista: '2026-01-01',
  dataLimite: null,
  situacao: 'TOMAR_AGORA',
  aplicadaEm: null,
  lote: null,
  local: null,
  ...campos,
});

const extra = (campos: Partial<VacinaExtra> = {}): VacinaExtra => ({
  id: 'x1',
  nome: 'Meningo B',
  aplicadaEm: '2026-04-10',
  lote: 'L9',
  local: 'Clínica',
  ...campos,
});

const grupo = (doses: Dose[]): GrupoVacinas => ({
  idadeMeses: 0,
  rotulo: 'Ao nascer',
  data: '2026-01-01',
  aplicadas: 0,
  total: doses.length,
  doses,
});

const HOJE = '2026-12-19';

describe('ultimoLocalUsado', () => {
  it('o local da dose aplicada mais recente, em qualquer grupo', () => {
    const grupos = [
      grupo([dose({ aplicadaEm: '2026-02-01', local: 'UBS Centro' })]),
      grupo([dose({ aplicadaEm: '2026-06-01', local: 'UBS Bairro' }), dose({ aplicadaEm: null, local: 'Outra' })]),
    ];
    expect(ultimoLocalUsado(grupos)).toBe('UBS Bairro');
  });

  it('dose aplicada sem local não conta', () => {
    const grupos = [grupo([dose({ aplicadaEm: '2026-02-01', local: 'UBS' }), dose({ aplicadaEm: '2026-09-01' })])];
    expect(ultimoLocalUsado(grupos)).toBe('UBS');
  });

  it('sem nenhuma dose com local fica vazio', () => {
    expect(ultimoLocalUsado([grupo([dose()])])).toBe('');
    expect(ultimoLocalUsado([])).toBe('');
  });
});

describe('legendaDaDose', () => {
  it('aplicada: a dose, a data e o local', () => {
    expect(legendaDaDose(dose({ aplicadaEm: '2026-05-01', local: 'UBS' }))).toBe('Dose única · 1 mai 2026 · UBS');
  });

  it('pendente com prazo mostra até quando', () => {
    expect(legendaDaDose(dose({ dataLimite: '2027-03-02' }))).toBe('Dose única · até 2 mar 2027');
  });

  it('aplicada não mostra o prazo; sem nada fica só a dose', () => {
    expect(legendaDaDose(dose({ aplicadaEm: '2026-05-01', dataLimite: '2027-03-02' }))).toBe('Dose única · 1 mai 2026');
    expect(legendaDaDose(dose())).toBe('Dose única');
  });
});

describe('mostraSituacao', () => {
  it('só as situações com rótulo e que não são aplicada', () => {
    expect(mostraSituacao('TOMAR_AGORA')).toBe(true);
    expect(mostraSituacao('ATRASADA')).toBe(true);
    expect(mostraSituacao('PRAZO_ENCERRADO')).toBe(true);
    expect(mostraSituacao('APLICADA')).toBe(false);
    expect(mostraSituacao('FUTURA')).toBe(false);
  });
});

describe('acaoDaDose', () => {
  it('quem não pode editar não tem ação', () => {
    expect(acaoDaDose(dose({ aplicadaEm: '2026-05-01' }), false)).toBe('nenhuma');
    expect(acaoDaDose(dose(), false)).toBe('nenhuma');
  });

  it('aplicada pode ser editada', () => {
    expect(acaoDaDose(dose({ aplicadaEm: '2026-05-01', situacao: 'APLICADA' }), true)).toBe('editar');
  });

  it('pendente pode ser registrada, menos a futura', () => {
    expect(acaoDaDose(dose({ situacao: 'ATRASADA' }), true)).toBe('registrar');
    expect(acaoDaDose(dose({ situacao: 'FUTURA' }), true)).toBe('nenhuma');
  });
});

describe('edição', () => {
  const doseAplicada: Edicao = { tipo: 'dose', dose: dose({ aplicadaEm: '2026-05-01', lote: 'A1', local: 'UBS' }) };
  const dosePendente: Edicao = { tipo: 'dose', dose: dose() };
  const extraNova: Edicao = { tipo: 'extra', extra: null };
  const extraSalva: Edicao = { tipo: 'extra', extra: extra() };

  it('título: a vacina e a dose, ou "Outra vacina"', () => {
    expect(tituloDaEdicao(dosePendente)).toBe('BCG · Dose única');
    expect(tituloDaEdicao(extraNova)).toBe('Outra vacina');
    expect(tituloDaEdicao(null)).toBe('Outra vacina');
  });

  it('já registrada: dose aplicada ou extra salva', () => {
    expect(edicaoJaRegistrada(doseAplicada)).toBe(true);
    expect(edicaoJaRegistrada(extraSalva)).toBe(true);
    expect(edicaoJaRegistrada(dosePendente)).toBe(false);
    expect(edicaoJaRegistrada(extraNova)).toBe(false);
  });

  it('dose aplicada abre com o que foi gravado', () => {
    expect(formDaEdicao(doseAplicada, 'Outro', HOJE)).toEqual({
      nome: '',
      data: '2026-05-01',
      lote: 'A1',
      local: 'UBS',
    });
  });

  it('dose pendente abre com hoje e o último local usado', () => {
    expect(formDaEdicao(dosePendente, 'UBS Bairro', HOJE)).toEqual({
      nome: '',
      data: HOJE,
      lote: '',
      local: 'UBS Bairro',
    });
  });

  it('extra salva abre com o nome dela; extra nova vazia', () => {
    expect(formDaEdicao(extraSalva, 'UBS', HOJE)).toEqual({
      nome: 'Meningo B',
      data: '2026-04-10',
      lote: 'L9',
      local: 'Clínica',
    });
    expect(formDaEdicao(extraNova, 'UBS', HOJE)).toEqual({ nome: '', data: HOJE, lote: '', local: 'UBS' });
  });
});
