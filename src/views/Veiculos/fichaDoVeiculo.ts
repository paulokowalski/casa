import type { ConsultaFipe, FichaTecnica, Veiculo } from '../../types/veiculos';
import { inteiro, reais } from '../../utils/numeroDigitado';

export interface Ficha {
  placa: string;
  cor: string;
  motor: string;
  potenciaCv: string;
  cambio: string;
  consumoCidade: string;
  consumoEstrada: string;
  quilometragem: string;
  observacoes: string;
}

export type Erros = Partial<Record<keyof Ficha, string>>;

export const FICHA_VAZIA: Ficha = {
  placa: '',
  cor: '',
  motor: '',
  potenciaCv: '',
  cambio: '',
  consumoCidade: '',
  consumoEstrada: '',
  quilometragem: '',
  observacoes: '',
};

const PLACA = /^[A-Za-z]{3}-?\d[A-Za-z0-9]\d{2}$/;
const CONSUMO = /^\d{1,3}([.,]\d)?$/;
const CODIGO_FIPE = /^\d{6}-\d$/;
const POTENCIA_MAXIMA_CV = 2000;

const texto = (valor: string | number | null) => (valor === null ? '' : String(valor).replace('.', ','));
const vazioENulo = (valor: string) => (valor.trim() === '' ? null : valor.trim());
const semPontoDeMilhar = (valor: string) => valor.replace(/\./g, '');

export function fichaDo(veiculo: Veiculo): Ficha {
  const f = veiculo.ficha;
  return {
    placa: f.placa ?? '',
    cor: f.cor ?? '',
    motor: f.motor ?? '',
    potenciaCv: texto(f.potenciaCv),
    cambio: f.cambio ?? '',
    consumoCidade: texto(f.consumoCidade),
    consumoEstrada: texto(f.consumoEstrada),
    quilometragem: texto(f.quilometragem),
    observacoes: f.observacoes ?? '',
  };
}

export function consultaDo(veiculo: Veiculo): ConsultaFipe {
  return {
    codigoFipe: veiculo.codigoFipe,
    anoModelo: veiculo.anoModelo,
    marca: veiculo.marca,
    modelo: veiculo.modelo,
    ano: veiculo.ano,
    combustivel: veiculo.combustivel,
    valor: veiculo.valorAtual ?? 0,
    mesReferencia: veiculo.mesReferencia ?? '',
  };
}

const consumoValido = (valor: string) => CONSUMO.test(valor) && (reais(valor) ?? 0) > 0;

export function errosDa(ficha: Ficha): Erros {
  const erros: Erros = {};
  const placa = ficha.placa.trim();
  if (placa && !PLACA.test(placa)) erros.placa = 'Ex.: ABC1D23 ou ABC-1234';
  const potencia = inteiro(ficha.potenciaCv);
  if (potencia !== null && !(potencia > 0 && potencia <= POTENCIA_MAXIMA_CV)) erros.potenciaCv = 'Número inteiro';
  const quilometragem = inteiro(semPontoDeMilhar(ficha.quilometragem));
  if (quilometragem !== null && Number.isNaN(quilometragem)) erros.quilometragem = 'Número inteiro';
  for (const campo of ['consumoCidade', 'consumoEstrada'] as const) {
    const consumo = ficha[campo].trim();
    if (consumo && !consumoValido(consumo)) erros[campo] = 'Ex.: 9,5';
  }
  return erros;
}

export function fichaParaApi(ficha: Ficha): FichaTecnica {
  return {
    placa: vazioENulo(ficha.placa),
    cor: vazioENulo(ficha.cor),
    motor: vazioENulo(ficha.motor),
    potenciaCv: inteiro(ficha.potenciaCv),
    cambio: vazioENulo(ficha.cambio),
    consumoCidade: reais(ficha.consumoCidade),
    consumoEstrada: reais(ficha.consumoEstrada),
    quilometragem: inteiro(semPontoDeMilhar(ficha.quilometragem)),
    observacoes: vazioENulo(ficha.observacoes),
  };
}

export const codigoFipeValido = (codigo: string) => CODIGO_FIPE.test(codigo.trim());
