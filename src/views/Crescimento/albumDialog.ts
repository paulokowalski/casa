import { dataLonga, kg, numero, numeroParaTexto, primeiroNome } from './formato';
import type { DadosCartao } from './cartao';
import type { AlbumInput, Crianca, Foto, Lugar, Registro } from '../../types/crescimento';

export interface FormDoLugar {
  titulo: string;
  data: string;
  legenda: string;
  peso: string;
}

const TITULO_DO_MOMENTO_SEM_NOME = 'Momento especial';
const CHAVE_DO_NASCIMENTO = 'nascimento';

export const ehMomentoEspecial = (lugar: Lugar | null): boolean => !lugar || lugar.tipo === 'ESPECIAL';

export const ehMesversario = (lugar: Lugar | null): boolean => lugar?.tipo === 'MESVERSARIO';

export function tituloDoDialogo(lugar: Lugar | null): string {
  if (!lugar) return 'Novo momento especial';
  return lugar.tipo === 'MESVERSARIO' ? `Mêsversário · ${lugar.titulo}` : lugar.titulo;
}

function dataInicial(lugar: Lugar | null, hoje: string): string {
  if (lugar?.data) return lugar.data;
  const prevista = lugar?.dataPrevista;
  return prevista && prevista <= hoje ? prevista : hoje;
}

export const formInicialDoLugar = (lugar: Lugar | null, hoje: string): FormDoLugar => ({
  titulo: lugar?.tipo === 'ESPECIAL' ? lugar.titulo : '',
  data: dataInicial(lugar, hoje),
  legenda: lugar?.texto ?? '',
  peso: numeroParaTexto(lugar?.pesoKg),
});

export const dadosParaGuardar = (lugar: Lugar | null, form: FormDoLugar, fotos: Foto[]): AlbumInput => ({
  data: form.data,
  texto: form.legenda,
  albumTitulo: ehMomentoEspecial(lugar) ? form.titulo : null,
  pesoKg: ehMesversario(lugar) ? numero(form.peso) : null,
  fotoIds: fotos.map((f) => f.id),
});

function tituloDoCartao(lugar: Lugar | null, form: FormDoLugar): string {
  if (ehMomentoEspecial(lugar)) return form.titulo || TITULO_DO_MOMENTO_SEM_NOME;
  return lugar?.titulo ?? '';
}

export function dadosDoCartao(lugar: Lugar | null, form: FormDoLugar, crianca: Crianca, capa: Foto): DadosCartao {
  const peso = numero(form.peso);
  return {
    fotoUrl: capa.urls.media,
    numero: lugar?.numero ?? null,
    unidade: lugar?.unidade ?? null,
    titulo: tituloDoCartao(lugar, form),
    nome: crianca.nome,
    data: dataLonga(form.data),
    detalhe: ehMesversario(lugar) && peso ? kg(peso) : null,
    sexo: crianca.sexo,
  };
}

export const nomeDoArquivoDoCartao = (crianca: Crianca, lugar: Lugar | null): string =>
  `${primeiroNome(crianca.nome)}-${lugar?.chave ?? 'momento'}.jpg`;

export function avisoDaDataPrevista(lugar: Lugar | null): string | null {
  if (!ehMesversario(lugar) || !lugar?.dataPrevista) return null;
  const quando = lugar.chave === CHAVE_DO_NASCIMENTO ? 'Nascimento' : 'Mêsversário';
  return `${quando} em ${dataLonga(lugar.dataPrevista)}.`;
}

export const formComRegistro = (atual: FormDoLugar, registro: Registro): FormDoLugar => ({
  ...atual,
  data: registro.data,
  legenda: registro.texto ?? '',
  peso: registro.medicao?.peso ? numeroParaTexto(registro.medicao.peso.valor) : atual.peso,
});

export const podeGuardar = ({
  travado,
  carregando,
  temFotos,
  pesoInvalido,
}: {
  travado: boolean;
  carregando: boolean;
  temFotos: boolean;
  pesoInvalido: boolean;
}) => !travado && !carregando && temFotos && !pesoInvalido;
