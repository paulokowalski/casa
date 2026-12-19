import type { Crianca, CriancaInput, Foto, Sexo } from '../../types/crescimento';
import { numero, numeroInvalido, numeroParaTexto } from './formato';

export type MedidaDoNascimento = 'semanas' | 'peso' | 'comprimento' | 'perimetro';

export interface FormDaCrianca {
  nome: string;
  nascimento: string;
  sexo: Sexo;
  semanas: string;
  peso: string;
  comprimento: string;
  perimetro: string;
}

export type MedidasInvalidas = Record<MedidaDoNascimento, boolean>;

const normalizado = (nome: string) => nome.trim().toLowerCase();

export function formDaCrianca(crianca: Crianca | null | undefined): FormDaCrianca {
  return {
    nome: crianca?.nome ?? '',
    nascimento: crianca?.nascimento ?? '',
    sexo: crianca?.sexo ?? 'F',
    semanas: numeroParaTexto(crianca?.idadeGestacionalSemanas),
    peso: numeroParaTexto(crianca?.pesoNascerKg),
    comprimento: numeroParaTexto(crianca?.comprimentoNascerCm),
    perimetro: numeroParaTexto(crianca?.perimetroNascerCm),
  };
}

export function medidasInvalidas(form: FormDaCrianca): MedidasInvalidas {
  return {
    semanas: numeroInvalido(form.semanas),
    peso: numeroInvalido(form.peso),
    comprimento: numeroInvalido(form.comprimento),
    perimetro: numeroInvalido(form.perimetro),
  };
}

export function podeSalvarCrianca(form: FormDaCrianca): boolean {
  const algumInvalido = Object.values(medidasInvalidas(form)).some(Boolean);
  return !algumInvalido && form.nome.trim() !== '' && form.nascimento !== '';
}

export function dadosDaCrianca(form: FormDaCrianca, crianca: Crianca | null | undefined, fotos: Foto[]): CriancaInput {
  return {
    nome: form.nome,
    nascimento: form.nascimento,
    sexo: form.sexo,
    idadeGestacionalSemanas: numero(form.semanas),
    pesoNascerKg: numero(form.peso),
    comprimentoNascerCm: numero(form.comprimento),
    perimetroNascerCm: numero(form.perimetro),
    fotoId: crianca ? (fotos.at(-1)?.id ?? null) : null,
  };
}

export function nomeConfere(confirmacao: string, crianca: Crianca | null | undefined): boolean {
  return Boolean(crianca) && normalizado(confirmacao) === normalizado(crianca?.nome ?? '');
}

export function sexoDe(valor: string): Sexo {
  return valor === 'M' ? 'M' : 'F';
}
