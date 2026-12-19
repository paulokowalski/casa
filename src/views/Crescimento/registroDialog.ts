import { numero, numeroInvalido, numeroParaTexto } from './formato';
import type { Foto, Registro, RegistroInput, TipoRegistro } from '../../types/crescimento';

export interface FormDoRegistro {
  tipo: TipoRegistro;
  data: string;
  descricao: string;
  peso: string;
  comprimento: string;
  perimetro: string;
  profissional: string;
  retorno: string;
}

export type CampoDeMedida = 'peso' | 'comprimento' | 'perimetro';

export type CamposInvalidos = Record<CampoDeMedida, boolean>;

const PREFIXO_DO_MOMENTO_ESPECIAL = 'especial-';

const ROTULO_DA_DESCRICAO: Record<TipoRegistro, string> = {
  CONSULTA: 'O que o médico disse',
  PESAGEM: 'Observação',
  MOMENTO: 'O que aconteceu?',
};

export const temMedidas = (tipo: TipoRegistro): boolean => tipo !== 'MOMENTO';

export function formInicialDoRegistro(
  registro: Registro | null,
  tipoInicial: TipoRegistro,
  hoje: string,
): FormDoRegistro {
  const medicao = registro?.medicao;
  return {
    tipo: registro?.tipo ?? tipoInicial,
    data: registro?.data ?? hoje,
    descricao: registro?.texto ?? '',
    peso: numeroParaTexto(medicao?.peso?.valor),
    comprimento: numeroParaTexto(medicao?.comprimento?.valor),
    perimetro: numeroParaTexto(medicao?.perimetro?.valor),
    profissional: registro?.profissional ?? '',
    retorno: registro?.proximaConsulta ?? '',
  };
}

export function dadosDoRegistro(form: FormDoRegistro, registro: Registro | null, fotos: Foto[]): RegistroInput {
  const ehConsulta = form.tipo === 'CONSULTA';
  const comMedidas = temMedidas(form.tipo);
  const album = registro?.album;
  return {
    data: form.data,
    tipo: form.tipo,
    texto: form.descricao,
    profissional: ehConsulta ? form.profissional : null,
    proximaConsulta: ehConsulta && form.retorno ? form.retorno : null,
    albumChave: album?.chave ?? null,
    albumTitulo: album?.chave.startsWith(PREFIXO_DO_MOMENTO_ESPECIAL) ? album.titulo : null,
    pesoKg: comMedidas ? numero(form.peso) : null,
    comprimentoCm: comMedidas ? numero(form.comprimento) : null,
    perimetroCm: comMedidas ? numero(form.perimetro) : null,
    fotoIds: fotos.map((f) => f.id),
  };
}

export function camposInvalidos(form: FormDoRegistro): CamposInvalidos {
  const comMedidas = temMedidas(form.tipo);
  return {
    peso: comMedidas && numeroInvalido(form.peso),
    comprimento: comMedidas && numeroInvalido(form.comprimento),
    perimetro: comMedidas && numeroInvalido(form.perimetro),
  };
}

export const temCampoInvalido = (invalidos: CamposInvalidos): boolean => Object.values(invalidos).some(Boolean);

export const rotuloDaDescricao = (tipo: TipoRegistro): string => ROTULO_DA_DESCRICAO[tipo];
