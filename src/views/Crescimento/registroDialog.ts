import { cm, dataCurta, kg, numero, numeroInvalido, numeroParaTexto } from './formato';
import type { ConsultaMarcada, Foto, Medicao, Registro, RegistroInput, TipoRegistro } from '../../types/crescimento';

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

export interface RespostaDaMarcada {
  id: string;
  ehEla: boolean;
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

export function formDaMarcada(consulta: ConsultaMarcada, hoje: string): FormDoRegistro {
  return {
    ...formInicialDoRegistro(null, 'CONSULTA', hoje),
    data: consulta.data < hoje ? consulta.data : hoje,
    profissional: consulta.profissional ?? '',
  };
}

export const consultaFechada = (marcada: ConsultaMarcada | null, resposta: RespostaDaMarcada | null): string | null =>
  marcada && resposta?.id === marcada.id && resposta.ehEla ? marcada.id : null;

export const faltaResponder = (marcada: ConsultaMarcada | null, resposta: RespostaDaMarcada | null): boolean =>
  marcada !== null && resposta?.id !== marcada.id;

export function avisoDaExclusao(registro: Registro | null, hoje: string): string {
  const texto = 'As fotos e as medidas deste registro também serão apagadas.';
  const retorno = registro?.proximaConsulta;
  return retorno && retorno >= hoje ? `${texto} Se o retorno dele ainda estiver marcado, ele também sai.` : texto;
}

export const rotuloDaDescricao = (tipo: TipoRegistro): string => ROTULO_DA_DESCRICAO[tipo];

interface LimitesDaMedida {
  minimo: number;
  maximo: number;
  aumentoPorDia: number;
  margemDoAumento: number;
  queda: (anterior: number) => number;
  formatar: (valor: number) => string;
}

const QUEDA_MAXIMA_DO_PESO = 0.15;
const MS_POR_DIA = 86_400_000;

const LIMITES: Record<CampoDeMedida, LimitesDaMedida> = {
  peso: {
    minimo: 0.4,
    maximo: 40,
    aumentoPorDia: 0.06,
    margemDoAumento: 0.5,
    queda: (anterior) => anterior * QUEDA_MAXIMA_DO_PESO,
    formatar: kg,
  },
  comprimento: { minimo: 30, maximo: 130, aumentoPorDia: 0.15, margemDoAumento: 3, queda: () => 3, formatar: cm },
  perimetro: { minimo: 25, maximo: 60, aumentoPorDia: 0.1, margemDoAumento: 2, queda: () => 2, formatar: cm },
};

const diasEntre = (de: string, ate: string): number => Math.round((Date.parse(ate) - Date.parse(de)) / MS_POR_DIA);

function ultimaAntes(campo: CampoDeMedida, medicoes: Medicao[], data: string, propriaMedicaoId: string | null) {
  return [...medicoes]
    .filter((m) => m.id !== propriaMedicaoId && m.data <= data && m[campo] !== null)
    .sort((a, b) => b.data.localeCompare(a.data))[0];
}

export function avisoDaMedida(
  campo: CampoDeMedida,
  texto: string,
  medicoes: Medicao[],
  data: string,
  propriaMedicaoId: string | null,
): string | null {
  const valor = numero(texto);
  if (valor === null) return null;
  const limites = LIMITES[campo];
  const pergunta = `${limites.formatar(valor)} está certo?`;
  const anterior = ultimaAntes(campo, medicoes, data, propriaMedicaoId);
  const valorAnterior = anterior?.[campo]?.valor;
  if (anterior && valorAnterior !== undefined) {
    const aumentoAceito = limites.aumentoPorDia * diasEntre(anterior.data, data) + limites.margemDoAumento;
    const mudou = valor - valorAnterior;
    if (mudou > aumentoAceito || -mudou > limites.queda(valorAnterior))
      return `${pergunta} A última foi ${limites.formatar(valorAnterior)} em ${dataCurta(anterior.data)}.`;
  }
  if (valor < limites.minimo || valor > limites.maximo) return `${pergunta} Confira a vírgula.`;
  return null;
}

export type AvisosDasMedidas = Record<CampoDeMedida, string | null>;

export function avisosDasMedidas(
  form: FormDoRegistro,
  medicoes: Medicao[],
  propriaMedicaoId: string | null,
): AvisosDasMedidas {
  const aviso = (campo: CampoDeMedida) =>
    temMedidas(form.tipo) ? avisoDaMedida(campo, form[campo], medicoes, form.data, propriaMedicaoId) : null;
  return { peso: aviso('peso'), comprimento: aviso('comprimento'), perimetro: aviso('perimetro') };
}
