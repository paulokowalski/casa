import { describe, expect, it } from 'vitest';
import {
  acaoDaDose,
  edicaoJaRegistrada,
  formDaEdicao,
  legendaDaDose,
  mostraSituacao,
  proximaVacina,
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
  explicacao: null,
  aguardaAnterior: false,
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

describe('legendaDaDose com o motivo da data', () => {
  const explicacao = '60 dias depois da dose anterior';

  it('data empurrada mostra o dia e o motivo', () => {
    expect(legendaDaDose(dose({ dataPrevista: '2027-01-12', explicacao }))).toBe(
      'Dose única · 12 jan 2027, 60 dias depois da dose anterior',
    );
  });

  it('esperando a dose anterior mostra só o motivo, sem data', () => {
    expect(legendaDaDose(dose({ situacao: 'FUTURA', explicacao, aguardaAnterior: true }))).toBe(
      'Dose única · 60 dias depois da dose anterior',
    );
  });

  it('gripe registrada em Outras vacinas diz de onde veio', () => {
    const registrada = dose({ aplicadaEm: '2026-05-01', explicacao: 'registrada em Outras vacinas' });
    expect(legendaDaDose(registrada)).toBe('Dose única · 1 mai 2026 · registrada em Outras vacinas');
  });

  it('dose futura não mostra o prazo', () => {
    expect(legendaDaDose(dose({ situacao: 'FUTURA', dataLimite: '2031-03-02' }))).toBe('Dose única');
  });
});

describe('proximaVacina', () => {
  const futura = (campos: Partial<Dose>) => dose({ situacao: 'FUTURA', ...campos });

  it('conta as doses do dia mais perto, em qualquer grupo', () => {
    const grupos = [
      grupo([futura({ dataPrevista: '2027-01-12' }), futura({ dataPrevista: '2027-01-12', situacao: 'PROXIMA' })]),
      grupo([futura({ dataPrevista: '2027-03-01' }), futura({ dataPrevista: '2027-01-12' })]),
    ];
    expect(proximaVacina(grupos, HOJE)).toBe('Próxima: 3 vacinas em 12 de janeiro');
  });

  it('uma só aparece pelo nome', () => {
    expect(proximaVacina([grupo([futura({ vacina: 'Hepatite A', dataPrevista: '2027-01-12' })])], HOJE)).toBe(
      'Próxima: Hepatite A em 12 de janeiro',
    );
  });

  it('daqui a um ano ou mais mostra o ano', () => {
    const em = (dataPrevista: string) => proximaVacina([grupo([futura({ dataPrevista })])], HOJE);
    expect(em('2027-12-18')).toBe('Próxima: BCG em 18 de dezembro');
    expect(em('2027-12-19')).toBe('Próxima: BCG em 19 de dezembro de 2027');
  });

  it('não conta aplicada, para tomar, atrasada, encerrada nem a que espera a anterior', () => {
    const grupos = [
      grupo([
        dose({ situacao: 'APLICADA', aplicadaEm: '2026-05-01' }),
        dose(),
        dose({ situacao: 'ATRASADA' }),
        dose({ situacao: 'PRAZO_ENCERRADO' }),
        futura({ aguardaAnterior: true }),
      ]),
    ];
    expect(proximaVacina(grupos, HOJE)).toBeNull();
    expect(proximaVacina([], HOJE)).toBeNull();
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
    expect(acaoDaDose(dose({ aplicadaEm: '2026-05-01' }), false, HOJE)).toBe('nenhuma');
    expect(acaoDaDose(dose(), false, HOJE)).toBe('nenhuma');
  });

  it('aplicada pode ser editada', () => {
    expect(acaoDaDose(dose({ aplicadaEm: '2026-05-01', situacao: 'APLICADA' }), true, HOJE)).toBe('editar');
  });

  it('pendente pode ser registrada, menos a futura', () => {
    expect(acaoDaDose(dose({ situacao: 'ATRASADA' }), true, HOJE)).toBe('registrar');
    expect(acaoDaDose(dose({ situacao: 'FUTURA' }), true, HOJE)).toBe('nenhuma');
  });
});

describe('acaoDaDose nos casos novos', () => {
  it('a que espera a anterior pode ser registrada', () => {
    expect(acaoDaDose(dose({ situacao: 'FUTURA', aguardaAnterior: true }), true, HOJE)).toBe('registrar');
    expect(acaoDaDose(dose({ situacao: 'FUTURA', aguardaAnterior: true }), false, HOJE)).toBe('nenhuma');
  });

  it('a que espera a anterior só pode ser registrada depois de chegar a idade dela', () => {
    const espera = (dataPrevista: string) => dose({ situacao: 'FUTURA', aguardaAnterior: true, dataPrevista });
    expect(acaoDaDose(espera(HOJE), true, HOJE)).toBe('registrar');
    expect(acaoDaDose(espera('2026-12-20'), true, HOJE)).toBe('nenhuma');
  });

  it('a gripe registrada em Outras vacinas é editada por lá', () => {
    const registrada = dose({ aplicadaEm: '2026-05-01', explicacao: 'registrada em Outras vacinas' });
    expect(acaoDaDose(registrada, true, HOJE)).toBe('nenhuma');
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
