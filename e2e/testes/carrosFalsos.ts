import type { Page } from '@playwright/test';

export interface CuidadoFalso {
  id: string;
  tipo: string;
  nome: string | null;
  titulo: string;
  proximaData: string | null;
  proximaKm: number | null;
  previsaoPorKm: string | null;
  feitoEm: string | null;
  situacao: string;
}

export interface QuilometragemFalsa {
  id: string;
  km: number;
  data: string | null;
  kmPorMes: number | null;
}

interface CamposDoCarro {
  ano?: number;
  cuidados?: CuidadoFalso[];
  quilometragem?: QuilometragemFalsa | null;
}

const FICHA_VAZIA = {
  placa: null,
  cor: null,
  motor: null,
  potenciaCv: null,
  cambio: null,
  consumoCidade: null,
  consumoEstrada: null,
  quilometragem: null,
  observacoes: null,
};

const dois = (n: number) => String(n).padStart(2, '0');

export function mesesAtras(meses: number): string {
  const agora = new Date();
  const mes = new Date(agora.getFullYear(), agora.getMonth() - meses, 1);
  return `${dois(mes.getMonth() + 1)}/${mes.getFullYear()}`;
}

export function daquiA(dias: number): string {
  const agora = new Date();
  const dia = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + dias);
  return `${dia.getFullYear()}-${dois(dia.getMonth() + 1)}-${dois(dia.getDate())}`;
}

export const emBR = (iso: string) => iso.split('-').reverse().join('/');

export function carro(apelido: string, valores: [mesesAtras: number, valor: number][], campos: CamposDoCarro = {}) {
  const historico = valores.map(([meses, valor]) => ({ mesReferencia: mesesAtras(meses), valor }));
  const ultimo = historico[historico.length - 1];
  return {
    id: apelido,
    apelido,
    codigoFipe: '990001-1',
    anoModelo: `${campos.ano ?? 2019}-1`,
    marca: 'MARCA FIPE E2E',
    modelo: `MODELO ${apelido}`,
    ano: 2019,
    combustivel: 'Gasolina',
    ficha: FICHA_VAZIA,
    valorAtual: ultimo.valor,
    mesReferencia: ultimo.mesReferencia,
    historico,
    quilometragem: null,
    cuidados: [],
    atualizadoEm: '2026-12-01T10:00:00Z',
    ...campos,
  };
}

export function cuidado(titulo: string, campos: Partial<CuidadoFalso> = {}): CuidadoFalso {
  return {
    id: `cuidado-${titulo}`,
    tipo: 'IPVA',
    nome: null,
    titulo,
    proximaData: null,
    proximaKm: null,
    previsaoPorKm: null,
    feitoEm: null,
    situacao: 'EM_DIA',
    ...campos,
  };
}

export const responderCarros = (page: Page, carros: ReturnType<typeof carro>[]) =>
  page.route(/\/v1\/veiculos$/, (rota) => rota.fulfill({ json: carros }));
