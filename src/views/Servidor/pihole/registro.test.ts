import { describe, expect, it } from 'vitest';
import type { ConsultaPihole } from '../../../types/pihole';
import { camposDoFiltro, filtroDosCampos, nomeDoAparelho, regraContraria } from './registro';

function consulta(parcial: Partial<ConsultaPihole> = {}): ConsultaPihole {
  return {
    id: 1,
    hora: '2026-12-19T10:00:00Z',
    tipo: 'A',
    dominio: 'exemplo.com',
    cname: null,
    situacao: 'FORWARDED',
    bloqueada: false,
    clienteIp: '192.168.1.10',
    clienteNome: null,
    resposta: null,
    respostaMs: 3,
    servidorDns: null,
    ...parcial,
  };
}

describe('camposDoFiltro', () => {
  it('traz os campos do filtro e deixa vazio o que falta', () => {
    expect(camposDoFiltro({ dominio: 'a.com', tipo: 'AAAA' })).toEqual({
      dominio: 'a.com',
      cliente: '',
      situacao: '',
      tipo: 'AAAA',
    });
  });
});

describe('filtroDosCampos', () => {
  it('tira os espaços do domínio e do aparelho', () => {
    expect(filtroDosCampos({ dominio: '  a.com ', cliente: ' 192.168.1.* ', situacao: 'GRAVITY', tipo: 'A' })).toEqual({
      dominio: 'a.com',
      cliente: '192.168.1.*',
      situacao: 'GRAVITY',
      tipo: 'A',
    });
  });

  it('campo vazio ou só com espaços não entra no filtro', () => {
    expect(filtroDosCampos({ dominio: '   ', cliente: '', situacao: '', tipo: '' })).toStrictEqual({
      dominio: undefined,
      cliente: undefined,
      situacao: undefined,
      tipo: undefined,
    });
  });
});

describe('nomeDoAparelho', () => {
  it('usa o nome do aparelho quando existe', () => {
    expect(nomeDoAparelho(consulta({ clienteNome: 'celular' }))).toBe('celular');
  });

  it('sem nome usa o IP e sem nenhum dos dois mostra um traço', () => {
    expect(nomeDoAparelho(consulta())).toBe('192.168.1.10');
    expect(nomeDoAparelho(consulta({ clienteIp: null }))).toBe('—');
  });
});

describe('regraContraria', () => {
  it('consulta bloqueada pede para permitir e liberada pede para bloquear', () => {
    expect(regraContraria(consulta({ bloqueada: true }))).toBe('PERMITIDO');
    expect(regraContraria(consulta())).toBe('BLOQUEADO');
  });
});
